# helpers.py: small shared rules used by several route files.
#   - check_safe_text: blocks phone numbers, links and UPI IDs (tips, class tips, chat)
#   - refresh_tip_status: the 3-vote / 3-report rules (what the triggers in
#     docs/database/01_setup.sql do, written in Python so they work on SQLite too)
#   - walk_minutes: walking time from the PES main gate to a map pin
#   - author_label / tip_json: how a tip is sent to the frontend

import math
import re
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import Place, Report, Tip, User, Vote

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


def tip_json(db: Session, tip: Tip, viewer: User | None = None) -> dict:
    """Everything the frontend shows for one tip."""
    author = db.get(User, tip.author_id) if tip.author_id else None
    place = db.get(Place, tip.place_id) if tip.place_id else None
    true_votes = db.scalar(select(func.count()).select_from(Vote).where(Vote.tip_id == tip.id, Vote.value == "true"))
    my_vote = None
    if viewer is not None:
        vote = db.get(Vote, (tip.id, viewer.id))
        my_vote = vote.value if vote else None
    if tip.status == "verified":
        badge = "verified" if is_fresh(tip) else "may_be_outdated"
    else:
        badge = tip.status
    return {
        "id": tip.id,
        "title": tip.title,
        "body": tip.body,
        "category": tip.category,
        "status": tip.status,
        "badge": badge,
        "verified_by": true_votes,
        "author": author_label(author),
        "is_mine": viewer is not None and tip.author_id == viewer.id,
        "my_vote": my_vote,
        "source": tip.source,
        "place": {"id": place.id, "name": place.name} if place else None,
        "created_at": tip.created_at.isoformat(),
    }
