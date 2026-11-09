# buddy_routes.py: Hometown Buddy, private chats and hometown rooms.
# Rules (pitch deck + docs/database/01_setup.sql section 3e, updated by D-33 and D-34):
#   - only opted-in students are listed; faculty don't take part
#   - MENTORS: a fresher says hi to a senior; seniors never message first
#   - BATCHMATES (D-34): a fresher can also say hi to another fresher
#   - no limit on how many freshers a senior guides (D-33); the receiver accepts or declines
#   - anti-spam: at most 20 unanswered "hi"s sent per person per day
#   - a private chat opens only after the receiver accepts; only the two people can read it
#   - HOMETOWN ROOMS (D-34): one group chat per home state; only students from that
#     state can read and post; 3 reports hide a message; max 20 messages per 5 minutes
#   - no phone numbers, links or UPI IDs anywhere; report closes a private chat
# Match score: same home state 3 + each shared language 2 + same branch 1
#              (+ day scholars: same travel area 2, or both day scholars 1 - D-35).

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from .db import BuddyRequest, Message, Report, Room, RoomMessage, RoomMessageReport, User, get_db
from .helpers import check_safe_text
from .security import current_user

router = APIRouter(prefix="/api")

MAX_PENDING_PER_DAY = 20      # anti-spam for "Say hi"
ROOM_BURST = 20               # max room messages ...
ROOM_BURST_MINUTES = 5        # ... per this many minutes, per person
ROOM_HIDE_REPORTS = 3         # reports that hide a room message


def langs(user: User) -> set[str]:
    """The user's languages as a set of lower-case names."""
    return {x.strip().lower() for x in user.languages.split(",") if x.strip()}


def match(me: User, other: User) -> tuple[int, list[str]]:
    """Returns (score, reasons) for how well another student matches me."""
    score, reasons = 0, []
    if me.home_state and me.home_state == other.home_state:
        score += 3
        reasons.append(f"Also from {other.home_state}")
    shared = sorted(langs(me) & langs(other))
    if shared:
        score += 2 * len(shared)
        reasons.append("Speaks " + ", ".join(s.title() for s in shared))
    if me.branch and me.branch == other.branch:
        score += 1
        reasons.append(f"Same branch ({other.branch})")
    # Day scholars (D-35): travelling from the same area makes a good commute buddy.
    if me.stay == "day" and other.stay == "day":
        if me.commute_area and me.commute_area.strip().lower() == other.commute_area.strip().lower():
            score += 2
            reasons.append(f"Also travels from {other.commute_area}")
        else:
            score += 1
            reasons.append("Also a day scholar")
    return score, reasons


def person(user: User) -> dict:
    """Public profile for buddy cards (never the email, SRN or phone)."""
    return {"id": user.id, "name": user.name, "role": user.role, "year_of_study": user.year_of_study,
            "branch": user.branch, "home_state": user.home_state, "languages": user.languages,
            "stay": user.stay, "commute_area": user.commute_area if user.stay == "day" else ""}


def students_only(user: User = Depends(current_user)) -> User:
    if user.role == "faculty":
        raise HTTPException(403, "Hometown Buddy is for students")
    return user


def utc(dt: datetime) -> datetime:
    """Makes a time timezone-aware (SQLite forgets the timezone)."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


# GET /api/buddies
# Fresher: seniors (mentors) and other freshers (batchmates), best match first, with my
#          request status for each, batchmate requests waiting for me, and filter options.
# Senior:  requests waiting for me, and my accepted freshers.
# Filters (state, language, branch, hostel/PG) are applied in the browser, so they're instant.
@router.get("/buddies")
def buddies(user: User = Depends(students_only), db: Session = Depends(get_db)):
    if user.role == "fresher":
        # Every request I'm part of, in one query: sent by me (fresher_id) or to me (senior_id).
        involved = db.scalars(select(BuddyRequest).where(
            or_(BuddyRequest.fresher_id == user.id, BuddyRequest.senior_id == user.id))).all()
        sent = {r.senior_id: r for r in involved if r.fresher_id == user.id}
        received = {r.fresher_id: r for r in involved if r.senior_id == user.id}
        # How many freshers each senior already guides, in one grouped query.
        guiding = dict(db.execute(
            select(BuddyRequest.senior_id, func.count())
            .where(BuddyRequest.status == "accepted", BuddyRequest.kind == "mentor")
            .group_by(BuddyRequest.senior_id)
        ).all())
        others = db.scalars(select(User).where(
            User.role.in_(["senior", "fresher"]), User.buddy_opt_in.is_(True),
            User.is_verified.is_(True), User.id != user.id)).all()

        seniors, freshers, incoming = [], [], []
        for o in others:
            score, reasons = match(user, o)
            card = {**person(o), "score": score, "reasons": reasons}
            if o.role == "senior":
                req = sent.get(o.id)
                card["guiding"] = guiding.get(o.id, 0)
                card["request"] = {"id": req.id, "status": req.status, "direction": "sent"} if req else None
                seniors.append(card)
            else:
                req = sent.get(o.id) or received.get(o.id)
                direction = "sent" if o.id in sent else "received"
                card["request"] = {"id": req.id, "status": req.status, "direction": direction} if req else None
                freshers.append(card)
                if req and direction == "received" and req.status == "pending":
                    incoming.append(card)
        seniors.sort(key=lambda c: c["score"], reverse=True)
        freshers.sort(key=lambda c: c["score"], reverse=True)
        everyone = seniors + freshers + [person(user)]
        options = {
            "states": sorted({p["home_state"] for p in everyone if p["home_state"]}),
            "languages": sorted({lang.strip().title() for p in everyone for lang in p["languages"].split(",") if lang.strip()}),
            "branches": sorted({p["branch"] for p in everyone if p["branch"]}),
        }
        return {"role": "fresher", "seniors": seniors, "freshers": freshers,
                "incoming": incoming, "options": options}

    rows = db.scalars(select(BuddyRequest).where(BuddyRequest.senior_id == user.id,
                                                 BuddyRequest.status.in_(["pending", "accepted"]))
                      .order_by(BuddyRequest.created_at)).all()
    ids = {r.fresher_id for r in rows}
    people = {u.id: u for u in db.scalars(select(User).where(User.id.in_(ids)))} if ids else {}

    def card(r):
        fresher = people[r.fresher_id]
        _score, reasons = match(user, fresher)
        return {"request_id": r.id, "status": r.status, **person(fresher), "reasons": reasons}
    return {
        "role": "senior",
        "pending": [card(r) for r in rows if r.status == "pending"],
        "accepted": [card(r) for r in rows if r.status == "accepted"],
    }


class RequestIn(BaseModel):
    to_id: int | None = None       # the student to say hi to
    senior_id: int | None = None   # older name for the same thing (still accepted)


# POST /api/buddies/request  (freshers only) -> "Say hi" to a senior (mentor) or a fresher (batchmate)
@router.post("/buddies/request")
def say_hi(data: RequestIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    if user.role != "fresher":
        raise HTTPException(403, "Seniors never send the first request. Freshers say hi first")
    other = db.get(User, data.to_id or data.senior_id or 0)
    if other is None or other.id == user.id or other.role not in ("senior", "fresher") \
            or not other.buddy_opt_in or not other.is_verified:
        raise HTTPException(404, "Student not found")
    # Already connected in either direction?
    existing = db.scalar(select(BuddyRequest).where(or_(
        and_(BuddyRequest.fresher_id == user.id, BuddyRequest.senior_id == other.id),
        and_(BuddyRequest.fresher_id == other.id, BuddyRequest.senior_id == user.id))))
    if existing:
        if existing.fresher_id == other.id and existing.status == "pending":
            raise HTTPException(409, f"{other.name} already said hi to you. Accept their request instead")
        raise HTTPException(409, f"You've already said hi to {other.name}")
    # Anti-spam: limit unanswered requests sent in the last 24 hours.
    since = datetime.now(timezone.utc) - timedelta(days=1)
    recent = db.scalars(select(BuddyRequest.created_at).where(
        BuddyRequest.fresher_id == user.id, BuddyRequest.status == "pending")).all()
    if sum(1 for t in recent if utc(t) >= since) >= MAX_PENDING_PER_DAY:
        raise HTTPException(429, f"You've said hi to {MAX_PENDING_PER_DAY} people today. Wait for replies, then try again tomorrow")
    req = BuddyRequest(fresher_id=user.id, senior_id=other.id, status="pending",
                       kind="mentor" if other.role == "senior" else "peer")
    db.add(req)
    db.commit()
    return {"id": req.id, "status": req.status, "kind": req.kind}


class RespondIn(BaseModel):
    action: str   # "accept" or "decline"


# POST /api/buddies/{id}/respond  (the person who received the request) -> accept or decline
@router.post("/buddies/{request_id}/respond")
def respond(request_id: int, data: RespondIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    req = db.get(BuddyRequest, request_id)
    if req is None or req.senior_id != user.id:
        raise HTTPException(404, "Request not found")
    if req.status != "pending":
        raise HTTPException(400, "This request was already answered")
    if data.action == "accept":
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


# GET /api/chats -> my open private chats (accepted requests) with the last message
@router.get("/chats")
def chats(user: User = Depends(students_only), db: Session = Depends(get_db)):
    rows = db.scalars(select(BuddyRequest).where(BuddyRequest.status == "accepted",
                                                 or_(BuddyRequest.fresher_id == user.id, BuddyRequest.senior_id == user.id))).all()
    ids = {r.senior_id if user.id == r.fresher_id else r.fresher_id for r in rows}
    people = {u.id: u for u in db.scalars(select(User).where(User.id.in_(ids)))} if ids else {}
    result = []
    for r in rows:
        other = people[r.senior_id if user.id == r.fresher_id else r.fresher_id]
        last = db.scalar(select(Message).where(Message.request_id == r.id).order_by(Message.id.desc()).limit(1))
        result.append({"request_id": r.id, "kind": r.kind, "other": person(other),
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
    return {"other": person(other), "kind": req.kind, "messages": [message_json(m, user) for m in rows]}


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


# ---------- Hometown rooms (D-34) ----------

def my_room(db: Session, user: User) -> Room:
    """The room for the user's home state (created the first time someone opens it).
    Answers 400 if the student has no home state or hasn't opted in to Hometown Buddy."""
    if not user.home_state:
        raise HTTPException(400, "Add your home state to join your hometown room")
    if not user.buddy_opt_in:
        raise HTTPException(403, "Hometown rooms are for students who opted in to Hometown Buddy")
    room = db.scalar(select(Room).where(Room.state == user.home_state))
    if room is None:
        room = Room(state=user.home_state, name=f"{user.home_state} room")
        db.add(room)
        db.commit()
    return room


def room_message_json(m: RoomMessage, sender: User | None, user: User) -> dict:
    """A room message with the sender's first name and role (never SRN, email or phone)."""
    role = ""
    if sender is not None:
        role = "Fresher" if sender.role == "fresher" else f"Senior · {sender.year_of_study} yr"
    return {"id": m.id, "body": m.body, "mine": m.sender_id == user.id,
            "sender": sender.name if sender else "Student", "role": role,
            "branch": sender.branch if sender else "", "sent_at": m.sent_at.isoformat()}


# GET /api/rooms/mine?after=<id> -> my hometown room, how many students it has, and messages after <id>
@router.get("/rooms/mine")
def room_messages(after: int = 0, user: User = Depends(students_only), db: Session = Depends(get_db)):
    room = my_room(db, user)
    members = db.scalar(select(func.count()).select_from(User).where(
        User.home_state == room.state, User.role.in_(["fresher", "senior"]),
        User.buddy_opt_in.is_(True), User.is_verified.is_(True)))
    query = select(RoomMessage).where(RoomMessage.room_id == room.id, RoomMessage.hidden.is_(False))
    if after:
        rows = db.scalars(query.where(RoomMessage.id > after).order_by(RoomMessage.id)).all()
    else:   # first load: the latest 50 messages
        rows = list(reversed(db.scalars(query.order_by(RoomMessage.id.desc()).limit(50)).all()))
    ids = {m.sender_id for m in rows}
    senders = {u.id: u for u in db.scalars(select(User).where(User.id.in_(ids)))} if ids else {}
    return {"room": {"id": room.id, "name": room.name, "state": room.state, "members": members},
            "messages": [room_message_json(m, senders.get(m.sender_id), user) for m in rows]}


# POST /api/rooms/mine/messages -> post to my hometown room (safety filter + rate limit)
@router.post("/rooms/mine/messages")
def post_room_message(data: MessageIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    room = my_room(db, user)
    check_safe_text(data.body)
    since = datetime.now(timezone.utc) - timedelta(minutes=ROOM_BURST_MINUTES)
    recent = db.scalars(select(RoomMessage.sent_at).where(
        RoomMessage.sender_id == user.id).order_by(RoomMessage.id.desc()).limit(ROOM_BURST)).all()
    if len(recent) >= ROOM_BURST and all(utc(t) >= since for t in recent):
        raise HTTPException(429, "You're sending messages very fast. Please wait a few minutes")
    msg = RoomMessage(room_id=room.id, sender_id=user.id, body=data.body.strip())
    db.add(msg)
    db.commit()
    return room_message_json(msg, user, user)


# POST /api/rooms/messages/{id}/report -> report a room message (3 reports hide it)
@router.post("/rooms/messages/{message_id}/report")
def report_room_message(message_id: int, user: User = Depends(students_only), db: Session = Depends(get_db)):
    msg = db.get(RoomMessage, message_id)
    room = my_room(db, user)
    if msg is None or msg.room_id != room.id:
        raise HTTPException(404, "Message not found")
    if msg.sender_id == user.id:
        raise HTTPException(400, "You can't report your own message")
    if db.get(RoomMessageReport, (msg.id, user.id)):
        raise HTTPException(409, "You already reported this message")
    db.add(RoomMessageReport(message_id=msg.id, user_id=user.id))
    db.flush()
    reports = db.scalar(select(func.count()).select_from(RoomMessageReport).where(RoomMessageReport.message_id == msg.id))
    if reports >= ROOM_HIDE_REPORTS:
        msg.hidden = True
    db.commit()
    return {"ok": True, "hidden": msg.hidden}
