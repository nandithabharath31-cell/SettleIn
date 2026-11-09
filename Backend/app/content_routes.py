# content_routes.py: Student Map places, the First 7 Days plan, sample questions,
# Senior Tips (post, verify, edit, report), faculty Class tips (mystery feature),
# unanswered questions and the Home summary. All routes need login.

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from .db import (
    BuddyRequest, ClassTip, Place, PlanProgress, PlanTask, Report, SampleQuestion,
    Tip, TipReaction, UnansweredQuestion, User, Vote, get_db,
)
from .helpers import check_safe_text, refresh_tip_status, tip_json, tips_json, walk_minutes
from .security import current_user, faculty_only, senior_only


def students_only(user: User = Depends(current_user)) -> User:
    """Senior Tips are student-to-student advice: faculty get 403 (D-35)."""
    if user.role == "faculty":
        raise HTTPException(403, "Senior Tips are for students")
    return user


# Unanswered questions faculty see: only academic ones (classes, textbooks, exams...).
ACADEMIC_CATEGORIES = ("Academics",)

router = APIRouter(prefix="/api")

TIP_CATEGORIES = ["Food", "Print", "SIM", "Banking", "Transport", "Hostel", "Health", "College", "Laundry", "Shopping", "Other"]
CLASS_TIP_CATEGORIES = ["Textbooks", "Notebooks", "Assignments", "Attendance", "Exams", "Labs", "Classroom", "Other"]


# ---------- Student Map ----------

# GET /api/places
# Returns: every map pin with its walking time from the main gate.
@router.get("/places")
def list_places(user: User = Depends(current_user), db: Session = Depends(get_db)):
    places = db.scalars(select(Place).order_by(Place.category, Place.name)).all()
    # Verified senior tips about each place (map popups), fetched in ONE query for all places.
    tips_by_place = {}
    for t in db.scalars(select(Tip).where(Tip.place_id.is_not(None), Tip.status == "verified")):
        tips_by_place.setdefault(t.place_id, []).append(t)
    result = []
    for p in places:
        # Faculty see the places but not the student tips inside them (D-35).
        tips = [] if user.role == "faculty" else tips_by_place.get(p.id, [])
        result.append({
            "id": p.id, "name": p.name, "category": p.category, "lat": p.lat, "lng": p.lng,
            "timings": p.timings, "description": p.description, "walk_min": walk_minutes(p.lat, p.lng),
            "tips": [{"id": t.id, "title": t.title, "body": t.body} for t in tips],
        })
    return result


# ---------- First 7 Days ----------

# GET /api/plan
# Returns: the 7-day tasks that apply to this student (all + hostel or pg), with done ticks.
@router.get("/plan")
def get_plan(user: User = Depends(current_user), db: Session = Depends(get_db)):
    query = select(PlanTask).order_by(PlanTask.day, PlanTask.task_order)
    if user.role != "faculty":
        query = query.where(PlanTask.applies_to.in_(["all", user.stay]))
    tasks = db.scalars(query).all()
    done = set(db.scalars(select(PlanProgress.task_id).where(PlanProgress.user_id == user.id)).all())
    place_ids = {t.place_id for t in tasks if t.place_id}
    places = {p.id: p for p in db.scalars(select(Place).where(Place.id.in_(place_ids)))} if place_ids else {}
    result = []
    for t in tasks:
        place = places.get(t.place_id)
        result.append({
            "id": t.id, "day": t.day, "day_title": t.day_title, "task": t.task, "category": t.category,
            "applies_to": t.applies_to, "where_to_go": t.where_to_go, "what_to_carry": t.what_to_carry,
            "senior_tip": t.senior_tip, "done": t.id in done,
            "place": {"id": place.id, "name": place.name} if place else None,
        })
    return result


# POST /api/plan/{task_id}/toggle
# Ticks or unticks one task. Returns: {"done": true/false}.
@router.post("/plan/{task_id}/toggle")
def toggle_task(task_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if db.get(PlanTask, task_id) is None:
        raise HTTPException(404, "Task not found")
    row = db.get(PlanProgress, (user.id, task_id))
    if row:
        db.delete(row)
    else:
        db.add(PlanProgress(user_id=user.id, task_id=task_id))
    db.commit()
    return {"done": row is None}


# GET /api/sample-questions  -> the "Try asking..." chips
@router.get("/sample-questions")
def sample_questions(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(SampleQuestion).order_by(SampleQuestion.id)).all()
    return [{"id": q.id, "question": q.question, "category": q.category} for q in rows]


# ---------- Senior Tips ----------

class TipIn(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    body: str = Field(min_length=5, max_length=200)
    category: str
    place_id: int | None = None


class VoteIn(BaseModel):
    value: str   # "true", "not_true", "outdated"


class ReportIn(BaseModel):
    reason: str = ""


def check_tip_input(db: Session, data: TipIn) -> Place | None:
    """Validates a new or edited tip. Returns its place (or None)."""
    if data.category not in TIP_CATEGORIES:
        raise HTTPException(400, "Choose a category from the list")
    check_safe_text(data.title + " " + data.body)
    place = None
    if data.place_id is not None:
        place = db.get(Place, data.place_id)
        if place is None:
            raise HTTPException(400, "That place isn't on the map")
    return place


# GET /api/tips?category=Food&sort=top
# Everyone: verified tips (badge "verified" or "may_be_outdated"). Hidden tips never appear.
# sort: "top" = highest 👍 score first (ties: newest), anything else = newest verified first.
@router.get("/tips")
def list_tips(category: str = "", sort: str = "top", user: User = Depends(students_only), db: Session = Depends(get_db)):
    query = select(Tip).where(Tip.status == "verified").order_by(Tip.last_verified.desc())
    if category:
        query = query.where(Tip.category == category)
    tips = tips_json(db, db.scalars(query).all(), user)
    if sort == "top":
        tips.sort(key=lambda t: t["score"], reverse=True)   # stable: equal scores stay newest-first
    return {"categories": TIP_CATEGORIES, "tips": tips}


class ReactIn(BaseModel):
    value: str   # "up" (helpful) or "down" (not helpful)


# POST /api/tips/{id}/react  (anyone logged in, on verified tips, never their own)
# 👍 / 👎 a tip. Same choice again = undo; the other choice = switch. Returns the updated tip.
@router.post("/tips/{tip_id}/react")
def react_tip(tip_id: int, data: ReactIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    if data.value not in ("up", "down"):
        raise HTTPException(400, "Choose up or down")
    tip = db.get(Tip, tip_id)
    if tip is None or tip.status != "verified":
        raise HTTPException(404, "Tip not found")
    if tip.author_id == user.id:
        raise HTTPException(403, "You can't rate your own tip")
    value = 1 if data.value == "up" else -1
    reaction = db.get(TipReaction, (tip.id, user.id))
    if reaction is None:
        db.add(TipReaction(tip_id=tip.id, user_id=user.id, value=value))
    elif reaction.value == value:
        db.delete(reaction)          # clicked the same button again: undo
    else:
        reaction.value = value       # switched from 👍 to 👎 or back
    db.commit()
    return tip_json(db, tip, user)


# GET /api/tips/to-verify  (seniors) -> unverified tips by others, for "Help verify"
@router.get("/tips/to-verify")
def tips_to_verify(user: User = Depends(senior_only), db: Session = Depends(get_db)):
    query = select(Tip).where(Tip.status == "unverified").order_by(Tip.created_at.desc())
    tips = [t for t in db.scalars(query).all() if t.author_id != user.id]
    return tips_json(db, tips, user)


# GET /api/tips/mine  (seniors) -> my tips with their status
@router.get("/tips/mine")
def my_tips(user: User = Depends(senior_only), db: Session = Depends(get_db)):
    query = select(Tip).where(Tip.author_id == user.id).order_by(Tip.created_at.desc())
    return tips_json(db, db.scalars(query).all(), user)


# POST /api/tips  (seniors only; freshers get 403) -> new tip, starts Unverified
@router.post("/tips")
def add_tip(data: TipIn, user: User = Depends(senior_only), db: Session = Depends(get_db)):
    place = check_tip_input(db, data)
    tip = Tip(
        author_id=user.id, title=data.title.strip(), body=data.body.strip(), category=data.category,
        place_id=place.id if place else None, place_name=place.name if place else "",
        status="unverified", source="senior",
    )
    db.add(tip)
    db.commit()
    return tip_json(db, tip, user)


# PUT /api/tips/{id}  (author only) -> editing wipes the votes, so it must be verified again
@router.put("/tips/{tip_id}")
def edit_tip(tip_id: int, data: TipIn, user: User = Depends(senior_only), db: Session = Depends(get_db)):
    tip = db.get(Tip, tip_id)
    if tip is None or tip.author_id != user.id:
        raise HTTPException(404, "Tip not found")
    if tip.status == "hidden":
        raise HTTPException(400, "This tip is hidden after reports and can't be edited")
    place = check_tip_input(db, data)
    tip.title, tip.body, tip.category = data.title.strip(), data.body.strip(), data.category
    tip.place_id, tip.place_name = (place.id, place.name) if place else (None, "")
    db.execute(delete(Vote).where(Vote.tip_id == tip.id))
    tip.status, tip.last_verified = "unverified", None
    db.commit()
    return tip_json(db, tip, user)


# POST /api/tips/{id}/vote  (seniors, never on their own tip, one vote each; voting again changes it)
@router.post("/tips/{tip_id}/vote")
def vote_tip(tip_id: int, data: VoteIn, user: User = Depends(senior_only), db: Session = Depends(get_db)):
    if data.value not in ("true", "not_true", "outdated"):
        raise HTTPException(400, "Vote must be true, not_true or outdated")
    tip = db.get(Tip, tip_id)
    if tip is None or tip.status == "hidden":
        raise HTTPException(404, "Tip not found")
    if tip.author_id == user.id:
        raise HTTPException(403, "You can't verify your own tip")
    vote = db.get(Vote, (tip.id, user.id))
    if vote:
        vote.value = data.value
    else:
        db.add(Vote(tip_id=tip.id, voter_id=user.id, value=data.value))
    db.flush()
    refresh_tip_status(db, tip)
    db.commit()
    return tip_json(db, tip, user)


# POST /api/tips/{id}/report  (anyone, once per tip; 3 reports hide it)
@router.post("/tips/{tip_id}/report")
def report_tip(tip_id: int, data: ReportIn, user: User = Depends(students_only), db: Session = Depends(get_db)):
    tip = db.get(Tip, tip_id)
    if tip is None:
        raise HTTPException(404, "Tip not found")
    exists = db.scalar(select(Report).where(Report.reporter_id == user.id, Report.tip_id == tip_id))
    if exists:
        raise HTTPException(409, "You already reported this tip")
    db.add(Report(reporter_id=user.id, tip_id=tip_id, reason=data.reason[:200]))
    db.flush()
    refresh_tip_status(db, tip)
    db.commit()
    return {"ok": True, "hidden": tip.status == "hidden"}


# GET /api/unanswered  (seniors and faculty) -> questions Ask SettleIn couldn't answer yet
@router.get("/unanswered")
def unanswered(user: User = Depends(current_user), db: Session = Depends(get_db)):
    if user.role == "fresher":
        raise HTTPException(403, "Only seniors and faculty see these")
    query = select(UnansweredQuestion).order_by(UnansweredQuestion.created_at.desc())
    if user.role == "faculty":   # faculty only get academic questions (D-35)
        query = query.where(or_(*[UnansweredQuestion.category.contains(c) for c in ACADEMIC_CATEGORIES]))
    rows = db.scalars(query.limit(30)).all()
    return [{"id": q.id, "question": q.question, "category": q.category, "created_at": q.created_at.isoformat()} for q in rows]


# ---------- Class tips from PES faculty (mystery feature, D-30) ----------

class ClassTipIn(BaseModel):
    subject: str = Field(min_length=2, max_length=100)
    category: str
    body: str = Field(min_length=5, max_length=300)


def class_tip_json(db: Session, tip: ClassTip, viewer: User, authors: dict | None = None) -> dict:
    """What the frontend shows for one class tip. "authors" (id -> User) can be passed
    in by list routes so the authors are fetched once, not once per tip."""
    author = (authors or {}).get(tip.author_id) or db.get(User, tip.author_id)
    return {
        "id": tip.id, "subject": tip.subject, "category": tip.category, "body": tip.body,
        "author": author.name if author else "PES faculty",
        "department": author.department if author else "",
        "email": author.email if author else "",
        "is_mine": tip.author_id == viewer.id,
        "created_at": tip.created_at.isoformat(),
    }


# GET /api/class-tips?subject=...  (everyone) -> faculty tips, plus the list of subjects
@router.get("/class-tips")
def list_class_tips(subject: str = "", user: User = Depends(current_user), db: Session = Depends(get_db)):
    query = select(ClassTip).order_by(ClassTip.subject, ClassTip.created_at.desc())
    if subject:
        query = query.where(ClassTip.subject == subject)
    subjects = db.scalars(select(ClassTip.subject).distinct().order_by(ClassTip.subject)).all()
    tips = db.scalars(query).all()
    author_ids = {t.author_id for t in tips}
    authors = {u.id: u for u in db.scalars(select(User).where(User.id.in_(author_ids)))} if author_ids else {}
    return {
        "subjects": subjects,
        "categories": CLASS_TIP_CATEGORIES,
        "tips": [class_tip_json(db, t, user, authors) for t in tips],
    }


# POST /api/class-tips  (faculty only) -> live straight away (the staff email is the proof)
@router.post("/class-tips")
def add_class_tip(data: ClassTipIn, user: User = Depends(faculty_only), db: Session = Depends(get_db)):
    if data.category not in CLASS_TIP_CATEGORIES:
        raise HTTPException(400, "Choose a category from the list")
    check_safe_text(data.subject + " " + data.body)
    tip = ClassTip(author_id=user.id, subject=data.subject.strip(), category=data.category, body=data.body.strip())
    db.add(tip)
    db.commit()
    return class_tip_json(db, tip, user)


# DELETE /api/class-tips/{id}  (the faculty member who wrote it)
@router.delete("/class-tips/{tip_id}")
def delete_class_tip(tip_id: int, user: User = Depends(faculty_only), db: Session = Depends(get_db)):
    tip = db.get(ClassTip, tip_id)
    if tip is None or tip.author_id != user.id:
        raise HTTPException(404, "Class tip not found")
    db.delete(tip)
    db.commit()
    return {"ok": True}


# ---------- Home summary ----------

# GET /api/home -> the numbers and "next step" cards for this person's Home page
@router.get("/home")
def home(user: User = Depends(current_user), db: Session = Depends(get_db)):
    count = lambda q: db.scalar(select(func.count()).select_from(q.subquery()))  # noqa: E731
    # The three totals every Home page shows, in ONE database trip.
    verified_tips, class_tips, unanswered_n = db.execute(select(
        select(func.count()).select_from(Tip).where(Tip.status == "verified").scalar_subquery(),
        select(func.count()).select_from(ClassTip).scalar_subquery(),
        select(func.count()).select_from(UnansweredQuestion).scalar_subquery(),
    )).one()

    if user.role == "fresher":
        tasks = get_plan(user, db)
        next_task = next((t for t in tasks if not t["done"]), None)
        # My senior mentor (accepted first), and batchmates waiting for my answer (D-34).
        req = db.scalar(select(BuddyRequest).where(BuddyRequest.fresher_id == user.id, BuddyRequest.kind == "mentor",
                                                   BuddyRequest.status.in_(["accepted", "pending"]))
                        .order_by(BuddyRequest.status))
        buddy = None
        if req:
            senior = db.get(User, req.senior_id)
            buddy = {"status": req.status, "name": senior.name, "request_id": req.id}
        batchmate_requests = count(select(BuddyRequest.id).where(
            BuddyRequest.senior_id == user.id, BuddyRequest.kind == "peer", BuddyRequest.status == "pending"))
        return {
            "role": "fresher", "next_task": next_task,
            "plan_done": sum(t["done"] for t in tasks), "plan_total": len(tasks),
            "buddy": buddy, "batchmate_requests": batchmate_requests,
            "verified_tips": verified_tips, "class_tips": class_tips,
        }

    if user.role == "senior":
        to_verify = len([t for t in db.scalars(select(Tip).where(Tip.status == "unverified")).all() if t.author_id != user.id])
        mine = db.scalars(select(Tip).where(Tip.author_id == user.id)).all()
        votes_given = count(select(Vote.tip_id).where(Vote.voter_id == user.id))
        return {
            "role": "senior", "to_verify": to_verify,
            "pending_requests": count(select(BuddyRequest.id).where(BuddyRequest.senior_id == user.id, BuddyRequest.status == "pending")),
            "my_freshers": count(select(BuddyRequest.id).where(BuddyRequest.senior_id == user.id, BuddyRequest.status == "accepted")),
            "my_tips": len(mine), "my_verified_tips": sum(t.status == "verified" for t in mine),
            "votes_given": votes_given, "unanswered": unanswered_n, "verified_tips": verified_tips,
        }

    mine = count(select(ClassTip.id).where(ClassTip.author_id == user.id))
    academic = count(select(UnansweredQuestion.id).where(
        or_(*[UnansweredQuestion.category.contains(c) for c in ACADEMIC_CATEGORIES])))
    return {"role": "faculty", "my_class_tips": mine, "class_tips": class_tips, "unanswered": academic}
