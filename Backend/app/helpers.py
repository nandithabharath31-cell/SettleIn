# helpers.py: small shared rules used by several route files.
#   - check_safe_text: blocks phone numbers, links and UPI IDs (tips, class tips, chat)
#   - refresh_tip_status: the 3-vote / 3-report rules (what the triggers in
#     docs/database/01_setup.sql do, written in Python so they work on SQLite too)
#   - walk_minutes: walking time from the PES main gate to a map pin
#   - author_label / tips_json / tip_json: how tips are sent to the frontend (batched)

import math
import re
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import Place, Report, Tip, TipReaction, User, Vote

MAIN_GATE = (12.935866, 77.53652)   # PES University Main Gate (places.csv)
VERIFY_VOTES = 3                    # 3 seniors confirm -> Verified
HIDE_COUNT = 3                      # 3 "not true"/"outdated" votes, or 3 reports -> hidden
FRESH_DAYS = 90                     # verified tips older than this: "May be outdated", AI skips them

PHONE = re.compile(r"(\+?91[\s-]?)?\b\d{5}[\s-]?\d{5}\b")
LINK = re.compile(r"(https?://|www\.)", re.IGNORECASE)
UPI = re.compile(r"\b[\w.\-]+@(ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|upi|ibl|axl|apl)\b", re.IGNORECASE)


def check_safe_text(text: str) -> None:
    """Answers 400 if the text contains a phone number, a link or a UPI ID.
    Keeps contact details out of tips and chats (safety rule from the pitch deck)."""
    if PHONE.search(text):
        raise HTTPException(400, "Please remove the phone number. Keep chats and tips inside SettleIn.")
    if LINK.search(text):
        raise HTTPException(400, "Links aren't allowed. Describe the place instead.")
    if UPI.search(text):
        raise HTTPException(400, "UPI IDs aren't allowed, for your safety.")


def refresh_tip_status(db: Session, tip: Tip) -> None:
    """Works out a tip's status from its votes and reports, and saves it.
    3 'true' votes -> verified (last_verified = newest 'true' vote).
    3 'not true'/'outdated' votes, or 3 reports -> hidden."""
    votes = db.scalars(select(Vote).where(Vote.tip_id == tip.id)).all()
    yes = [v for v in votes if v.value == "true"]
    bad = [v for v in votes if v.value in ("not_true", "outdated")]
    reports = db.scalar(select(func.count()).select_from(Report).where(Report.tip_id == tip.id))
    if len(bad) >= HIDE_COUNT or reports >= HIDE_COUNT:
        tip.status = "hidden"
    elif len(yes) >= VERIFY_VOTES:
        tip.status = "verified"
        tip.last_verified = max(v.created_at for v in yes)
    else:
        tip.status = "unverified"
        tip.last_verified = None


def is_fresh(tip: Tip) -> bool:
    """True if the tip was verified within the last 90 days (the AI may use it)."""
    if tip.status != "verified" or tip.last_verified is None:
        return False
    when = tip.last_verified.replace(tzinfo=timezone.utc) if tip.last_verified.tzinfo is None else tip.last_verified
    return datetime.now(timezone.utc) - when <= timedelta(days=FRESH_DAYS)


def walk_minutes(lat: float, lng: float) -> int:
    """Walking time in minutes from the main gate (straight-line distance, ~75 m a minute)."""
    r = 6371000
    p1, p2 = math.radians(MAIN_GATE[0]), math.radians(lat)
    dp, dl = p2 - p1, math.radians(lng - MAIN_GATE[1])
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    metres = 2 * r * math.asin(math.sqrt(a))
    return max(1, round(metres * 1.3 / 75))   # x1.3: roads aren't straight lines


def author_label(user: User | None) -> str:
    """'Anjali · 3rd year, CSE (Core)' for a senior, 'SettleIn team' for imported tips."""
    if user is None:
        return "SettleIn team"
    if user.role == "faculty":
        return f"{user.name} · {user.department}"
    endings = {1: "st", 2: "nd", 3: "rd"}
    year = user.year_of_study or 0
    return f"{user.name} · {year}{endings.get(year, 'th')} year, {user.branch}"


def tips_json(db: Session, tips: list[Tip], viewer: User | None = None) -> list[dict]:
    """Everything the frontend shows for a LIST of tips, loaded in 5 batch queries
    (authors, places, vote counts, my votes, ratings) instead of 5 queries per tip.
    The database is far away (Supabase, ~130 ms per trip), so batching is what makes
    pages like Senior Tips load fast."""
    if not tips:
        return []
    ids = [t.id for t in tips]
    author_ids = {t.author_id for t in tips if t.author_id}
    place_ids = {t.place_id for t in tips if t.place_id}
    authors = {u.id: u for u in db.scalars(select(User).where(User.id.in_(author_ids)))} if author_ids else {}
    places = {p.id: p for p in db.scalars(select(Place).where(Place.id.in_(place_ids)))} if place_ids else {}
    true_votes = dict(db.execute(
        select(Vote.tip_id, func.count()).where(Vote.tip_id.in_(ids), Vote.value == "true").group_by(Vote.tip_id)
    ).all())
    my_votes = {}
    if viewer is not None:
        my_votes = {v.tip_id: v.value for v in db.scalars(select(Vote).where(Vote.tip_id.in_(ids), Vote.voter_id == viewer.id))}
    # 👍 / 👎 ratings (D-32): counts, score and this viewer's own choice.
    up, down, mine = {}, {}, {}
    for r in db.scalars(select(TipReaction).where(TipReaction.tip_id.in_(ids))):
        if r.value > 0:
            up[r.tip_id] = up.get(r.tip_id, 0) + 1
        else:
            down[r.tip_id] = down.get(r.tip_id, 0) + 1
        if viewer is not None and r.user_id == viewer.id:
            mine[r.tip_id] = r.value

    result = []
    for tip in tips:
        if tip.status == "verified":
            badge = "verified" if is_fresh(tip) else "may_be_outdated"
        else:
            badge = tip.status
        place = places.get(tip.place_id)
        my = mine.get(tip.id, 0)
        result.append({
            "id": tip.id,
            "title": tip.title,
            "body": tip.body,
            "category": tip.category,
            "status": tip.status,
            "badge": badge,
            "verified_by": true_votes.get(tip.id, 0),
            "author": author_label(authors.get(tip.author_id)),
            "is_mine": viewer is not None and tip.author_id == viewer.id,
            "my_vote": my_votes.get(tip.id),
            "helpful": up.get(tip.id, 0),
            "not_helpful": down.get(tip.id, 0),
            "score": up.get(tip.id, 0) - down.get(tip.id, 0),
            "my_reaction": "up" if my > 0 else "down" if my < 0 else None,
            "source": tip.source,
            "place": {"id": place.id, "name": place.name} if place else None,
            "created_at": tip.created_at.isoformat(),
        })
    return result


def tip_json(db: Session, tip: Tip, viewer: User | None = None) -> dict:
    """Everything the frontend shows for one tip (after a vote, edit or rating)."""
    return tips_json(db, [tip], viewer)[0]
