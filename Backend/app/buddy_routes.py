# buddy_routes.py: Hometown Buddy and in-app chat.
# Rules (pitch deck + docs/database/01_setup.sql section 3e):
#   - only opted-in students are listed; faculty don't take part
#   - only a FRESHER can send a request, and only to a SENIOR (seniors never message first)
#   - a senior guides at most 3 freshers
#   - chat opens only after the senior accepts; only the two people can read it
#   - no phone numbers, links or UPI IDs in chat; report or block closes the chat
# Match score: same home state 3 + each shared language 2 + same branch 1.

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .db import BuddyRequest, Message, Report, User, get_db
from .helpers import check_safe_text
from .security import current_user

router = APIRouter(prefix="/api")

MAX_FRESHERS = 3


def langs(user: User) -> set[str]:
    """The user's languages as a set of lower-case names."""
    return {x.strip().lower() for x in user.languages.split(",") if x.strip()}


def match(fresher: User, senior: User) -> tuple[int, list[str]]:
    """Returns (score, reasons) for how well a senior matches a fresher."""
    score, reasons = 0, []
    if fresher.home_state and fresher.home_state == senior.home_state:
        score += 3
        reasons.append(f"Also from {senior.home_state}")
    shared = sorted(langs(fresher) & langs(senior))
    if shared:
        score += 2 * len(shared)
        reasons.append("Speaks " + ", ".join(s.title() for s in shared))
    if fresher.branch and fresher.branch == senior.branch:
        score += 1
        reasons.append(f"Same branch ({senior.branch})")
    return score, reasons


def person(user: User) -> dict:
    """Public profile for buddy cards (never the email, SRN or phone)."""
    return {"id": user.id, "name": user.name, "role": user.role, "year_of_study": user.year_of_study,
            "branch": user.branch, "home_state": user.home_state, "languages": user.languages}


def accepted_count(db: Session, senior_id: int) -> int:
    return db.scalar(select(func.count()).select_from(BuddyRequest)
                     .where(BuddyRequest.senior_id == senior_id, BuddyRequest.status == "accepted"))


def students_only(user: User = Depends(current_user)) -> User:
    if user.role == "faculty":
        raise HTTPException(403, "Hometown Buddy is for students")
    return user


# GET /api/buddies
# Fresher: matching seniors (best first) with my request status for each.
# Senior: requests waiting for me, and my accepted freshers.
@router.get("/buddies")
def buddies(user: User = Depends(students_only), db: Session = Depends(get_db)):
    if user.role == "fresher":
        mine = {r.senior_id: r for r in db.scalars(select(BuddyRequest).where(BuddyRequest.fresher_id == user.id)).all()}
        cards = []
        for senior in db.scalars(select(User).where(User.role == "senior", User.buddy_opt_in.is_(True), User.is_verified.is_(True))).all():
            score, reasons = match(user, senior)
            req = mine.get(senior.id)
            cards.append({**person(senior), "score": score, "reasons": reasons,
                          "full": accepted_count(db, senior.id) >= MAX_FRESHERS,
                          "request": {"id": req.id, "status": req.status} if req else None})
        cards.sort(key=lambda c: c["score"], reverse=True)
        return {"role": "fresher", "seniors": cards[:10]}

    rows = db.scalars(select(BuddyRequest).where(BuddyRequest.senior_id == user.id,
                                                 BuddyRequest.status.in_(["pending", "accepted"]))
                      .order_by(BuddyRequest.created_at)).all()
    def card(r):
        fresher = db.get(User, r.fresher_id)
        score, reasons = match(fresher, user)
        return {"request_id": r.id, "status": r.status, **person(fresher), "reasons": reasons}
    return {
        "role": "senior",
        "pending": [card(r) for r in rows if r.status == "pending"],
        "accepted": [card(r) for r in rows if r.status == "accepted"],
        "max": MAX_FRESHERS,
    }


class RequestIn(BaseModel):
    senior_id: int


# POST /api/buddies/request  (freshers only) -> "Say hi" to a senior
@router.post("/buddies/request")
def say_hi(data: RequestIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    if user.role != "fresher":
        raise HTTPException(403, "Seniors never send the first request. Freshers say hi first")
    senior = db.get(User, data.senior_id)
    if senior is None or senior.role != "senior" or not senior.buddy_opt_in:
        raise HTTPException(404, "Senior not found")
    if accepted_count(db, senior.id) >= MAX_FRESHERS:
        raise HTTPException(400, f"{senior.name} already guides 3 freshers. Try another senior")
    existing = db.scalar(select(BuddyRequest).where(BuddyRequest.fresher_id == user.id, BuddyRequest.senior_id == senior.id))
    if existing:
        raise HTTPException(409, "You've already said hi to this senior")
    req = BuddyRequest(fresher_id=user.id, senior_id=senior.id, status="pending")
    db.add(req)
    db.commit()
    return {"id": req.id, "status": req.status}


class RespondIn(BaseModel):
    action: str   # "accept" or "decline"


# POST /api/buddies/{id}/respond  (the senior on the request) -> accept or decline
@router.post("/buddies/{request_id}/respond")
def respond(request_id: int, data: RespondIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    req = db.get(BuddyRequest, request_id)
    if req is None or req.senior_id != user.id:
        raise HTTPException(404, "Request not found")
    if req.status != "pending":
        raise HTTPException(400, "This request was already answered")
    if data.action == "accept":
        if accepted_count(db, user.id) >= MAX_FRESHERS:
            raise HTTPException(400, "You already guide 3 freshers")
        req.status = "accepted"
    elif data.action == "decline":
        req.status = "declined"
    else:
        raise HTTPException(400, "Action must be accept or decline")
    db.commit()
    return {"id": req.id, "status": req.status}


class ReportUserIn(BaseModel):
    reason: str = Field(default="", max_length=200)


def my_request(db: Session, request_id: int, user: User) -> BuddyRequest:
    """The request if this user is one of its two people, else 404."""
    req = db.get(BuddyRequest, request_id)
    if req is None or user.id not in (req.fresher_id, req.senior_id):
        raise HTTPException(404, "Chat not found")
    return req


# POST /api/buddies/{id}/report  (either person) -> reports the other person and closes the chat
@router.post("/buddies/{request_id}/report")
def report_user(request_id: int, data: ReportUserIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    req = my_request(db, request_id, user)
    other = req.senior_id if user.id == req.fresher_id else req.fresher_id
    db.add(Report(reporter_id=user.id, reported_user_id=other, reason=data.reason or "Reported from buddy chat"))
    req.status = "closed"
    db.commit()
    return {"ok": True}


# GET /api/chats -> my open chats (accepted requests) with the last message
@router.get("/chats")
def chats(user: User = Depends(students_only), db: Session = Depends(get_db)):
    rows = db.scalars(select(BuddyRequest).where(BuddyRequest.status == "accepted",
                                                 or_(BuddyRequest.fresher_id == user.id, BuddyRequest.senior_id == user.id))).all()
    result = []
    for r in rows:
        other = db.get(User, r.senior_id if user.id == r.fresher_id else r.fresher_id)
        last = db.scalar(select(Message).where(Message.request_id == r.id).order_by(Message.id.desc()).limit(1))
        result.append({"request_id": r.id, "other": person(other),
                       "last": last.body if last else "", "last_at": last.sent_at.isoformat() if last else None})
    return result


class MessageIn(BaseModel):
    body: str = Field(min_length=1, max_length=1000)


def message_json(m: Message, user: User) -> dict:
    return {"id": m.id, "body": m.body, "mine": m.sender_id == user.id, "sent_at": m.sent_at.isoformat()}


# GET /api/chats/{id}/messages?after=<id> -> messages (only for the two people, only once accepted)
@router.get("/chats/{request_id}/messages")
def get_messages(request_id: int, after: int = 0, user: User = Depends(students_only), db: Session = Depends(get_db)):
    req = my_request(db, request_id, user)
    if req.status != "accepted":
        raise HTTPException(403, "This chat is closed")
    rows = db.scalars(select(Message).where(Message.request_id == req.id, Message.id > after).order_by(Message.id)).all()
    other = db.get(User, req.senior_id if user.id == req.fresher_id else req.fresher_id)
    return {"other": person(other), "messages": [message_json(m, user) for m in rows]}


# POST /api/chats/{id}/messages -> send one message (safety filter applies)
@router.post("/chats/{request_id}/messages")
def send_message(request_id: int, data: MessageIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    req = my_request(db, request_id, user)
    if req.status != "accepted":
        raise HTTPException(403, "This chat is closed")
    check_safe_text(data.body)
    msg = Message(request_id=req.id, sender_id=user.id, body=data.body.strip())
    db.add(msg)
    db.commit()
    return message_json(msg, user)
