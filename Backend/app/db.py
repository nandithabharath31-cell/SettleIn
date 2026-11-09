# db.py: the database for SettleIn.
# Every table the app uses is described here as a Python class, using
# SQLAlchemy. SQLAlchemy turns these classes into real tables and lets us
# read and write rows with Python instead of writing SQL by hand.
#
# The tables follow our database design in docs/database/01_setup.sql
# (places, plan_tasks, tips, votes, reports, buddy_requests, messages,
# unanswered_questions, sample_questions), adapted to our own login (D-26):
# "profiles" is our "users" table, and it also stores the password hash.
# New for the mystery feature (D-30): faculty users and the class_tips table.
#
# Where the data lives:
#   - no DATABASE_URL in Backend/.env -> a local SQLite file, Backend/data/settlein.db
#   - DATABASE_URL set (Supabase "session pooler" URI) -> Supabase PostgreSQL
# The same code works for both. The same tables as SQL: Backend/db/supabase_schema.sql

import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, unquote

from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey, Integer, String, Text,
    UniqueConstraint, create_engine, inspect, text,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND_DIR / "data"
ON_VERCEL = bool(os.getenv("VERCEL"))   # Vercel sets this; its file system is read-only

if ON_VERCEL and not os.getenv("DATABASE_URL"):
    raise RuntimeError("DATABASE_URL is not set in Vercel -> Settings -> Environment Variables (Supabase URI).")
if not os.getenv("DATABASE_URL"):
    DATA_DIR.mkdir(exist_ok=True)       # local SQLite file only when there's no Supabase

def clean_database_url(url: str) -> str:
    """Fixes the two usual problems with a Supabase URI pasted into .env:
    1. postgresql://  -> postgresql+psycopg://  (tells SQLAlchemy which driver to use)
    2. special characters in the password (@ # / : ? %) would break the address,
       e.g. 'pass@123' makes the server look like '123@aws-...'. The password is
       everything between the first ':' after the user name and the LAST '@',
       so we split there and encode it (@ -> %40) safely.
    3. options for other tools, like ?pgbouncer=true, are removed."""
    url = url.strip().strip('"').strip("'")
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            url = "postgresql+psycopg://" + url[len(prefix):]
    if not url.startswith("postgresql") or "@" not in url:
        return url
    scheme, rest = url.split("://", 1)
    credentials, host_part = rest.rsplit("@", 1)
    if ":" in credentials:
        user, password = credentials.split(":", 1)
        password = quote(unquote(password), safe="")   # unquote first so %40 isn't encoded twice
        credentials = f"{user}:{password}"
    # Drop options meant for other tools (e.g. Prisma's ?pgbouncer=true) that psycopg rejects.
    if "?" in host_part:
        address, query = host_part.split("?", 1)
        kept = [q for q in query.split("&") if q.split("=")[0] not in ("pgbouncer", "connection_limit", "pool_timeout")]
        host_part = address + ("?" + "&".join(kept) if kept else "")
    return f"{scheme}://{credentials}@{host_part}"


DATABASE_URL = clean_database_url(os.getenv("DATABASE_URL") or f"sqlite:///{DATA_DIR / 'settlein.db'}")

# The "engine" is the connection to the database.
# check_same_thread=False lets FastAPI use the SQLite file from several requests.
engine = create_engine(
    DATABASE_URL,
    # SQLite: allow use from several requests. PostgreSQL: prepare_threshold=None turns off
    # "prepared statements", which Supabase's pooler (port 6543, PgBouncer) doesn't support.
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {"prepare_threshold": None},
    # No pool_pre_ping: it adds a ~130 ms "are you alive?" trip to Supabase before every
    # request. Instead, connections are simply replaced every 4 minutes (pool_recycle),
    # before Supabase's pooler would drop them as idle.
    pool_recycle=240,
)

# A "session" is one conversation with the database: read, change, then commit.
SessionLocal = sessionmaker(bind=engine, autoflush=False)


def now():
    """Returns the current time in UTC (stored in every created_at column)."""
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    """Parent class of every table below."""


class User(Base):
    """One row per account: fresher, senior or faculty.
    Students: role, year and branch come from the SRN only.
    Faculty: no SRN; their official name@pes.edu email proves they are PES staff."""
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    srn: Mapped[str | None] = mapped_column(String(20), unique=True, nullable=True)  # students only
    email: Mapped[str] = mapped_column(String(80), unique=True)   # <SRN>@stu.pes.edu or name@pes.edu
    name: Mapped[str] = mapped_column(String(80))
    password_hash: Mapped[str] = mapped_column(String(100))       # bcrypt hash, never the password
    role: Mapped[str] = mapped_column(String(10))                 # "fresher", "senior" or "faculty"
    year_of_study: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 1 to 4, students only
    branch: Mapped[str] = mapped_column(String(40), default="")   # "CSE (Core)"
    campus: Mapped[str] = mapped_column(String(10), default="RR")
    stay: Mapped[str] = mapped_column(String(10), default="hostel")   # "hostel", "pg" or "day" (day scholar, D-35)
    commute_area: Mapped[str] = mapped_column(String(60), default="")  # day scholars: area they travel from (optional)
    home_state: Mapped[str] = mapped_column(String(40), default="")
    languages: Mapped[str] = mapped_column(String(120), default="")   # comma-separated
    buddy_opt_in: Mapped[bool] = mapped_column(Boolean, default=True)
    department: Mapped[str] = mapped_column(String(80), default="")   # faculty only
    subjects: Mapped[str] = mapped_column(String(200), default="")    # faculty only, comma-separated
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)  # true after the 6-digit code
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class EmailOtp(Base):
    """The pending 6-digit code for a user (only a hash of it is stored)."""
    __tablename__ = "email_otps"

    # "ondelete=CASCADE": if the user is deleted, their code goes too.
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    attempts: Mapped[int] = mapped_column(Integer, default=0)       # wrong tries so far (max 5)
    last_sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Place(Base):
    """A pin on the Student Map (docs/database/data/places.csv)."""
    __tablename__ = "places"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    category: Mapped[str] = mapped_column(String(20))   # Campus, Food, Print, Health, Transport
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    timings: Mapped[str] = mapped_column(String(80), default="")
    description: Mapped[str] = mapped_column(Text, default="")


class PlanTask(Base):
    """One task of the First 7 Days plan (docs/database/data/plan_tasks.csv)."""
    __tablename__ = "plan_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    day: Mapped[int] = mapped_column(Integer)                 # 1 to 7
    day_title: Mapped[str] = mapped_column(String(60))
    task_order: Mapped[int] = mapped_column(Integer)
    task: Mapped[str] = mapped_column(String(200))
    category: Mapped[str] = mapped_column(String(30), default="")
    applies_to: Mapped[str] = mapped_column(String(10), default="all")   # all, hostel, pg
    where_to_go: Mapped[str] = mapped_column(String(200), default="")
    place_id: Mapped[int | None] = mapped_column(ForeignKey("places.id", ondelete="SET NULL"), nullable=True)
    what_to_carry: Mapped[str] = mapped_column(String(200), default="")
    senior_tip: Mapped[str] = mapped_column(Text, default="")


class PlanProgress(Base):
    """One row for each First 7 Days task a student has ticked."""
    __tablename__ = "plan_progress"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    task_id: Mapped[int] = mapped_column(ForeignKey("plan_tasks.id", ondelete="CASCADE"), primary_key=True)


class Tip(Base):
    """A senior tip. status: unverified -> verified (3 'true' votes) or hidden
    (3 'not true'/'outdated' votes, or 3 reports). Kept up to date by app/tips_logic.py,
    which does what the triggers in docs/database/01_setup.sql do."""
    __tablename__ = "tips"

    id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    place_id: Mapped[int | None] = mapped_column(ForeignKey("places.id", ondelete="SET NULL"), nullable=True)
    place_name: Mapped[str] = mapped_column(String(100), default="")
    title: Mapped[str] = mapped_column(String(120), default="")
    category: Mapped[str] = mapped_column(String(30))
    body: Mapped[str] = mapped_column(Text)                    # 5 to 200 characters
    status: Mapped[str] = mapped_column(String(12), default="unverified")
    last_verified: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    source: Mapped[str] = mapped_column(String(10), default="senior")   # senior, team
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Vote(Base):
    """One vote per senior per tip. The two-column primary key makes that a database rule."""
    __tablename__ = "votes"

    tip_id: Mapped[int] = mapped_column(ForeignKey("tips.id", ondelete="CASCADE"), primary_key=True)
    voter_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    value: Mapped[str] = mapped_column(String(10))   # "true", "not_true", "outdated"
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class TipReaction(Base):
    """A 👍 (helpful, +1) or 👎 (not helpful, -1) on a verified tip, from anyone logged in.
    One per person per tip (two-column primary key). Separate from Vote: votes decide
    whether a tip is Verified; reactions only rank tips by how useful people found them (D-32)."""
    __tablename__ = "tip_reactions"

    tip_id: Mapped[int] = mapped_column(ForeignKey("tips.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    value: Mapped[int] = mapped_column(Integer)          # +1 or -1
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Report(Base):
    """A report on a tip or on a person (Hometown Buddy). 3 reports hide a tip."""
    __tablename__ = "reports"
    __table_args__ = (UniqueConstraint("reporter_id", "tip_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    tip_id: Mapped[int | None] = mapped_column(ForeignKey("tips.id", ondelete="CASCADE"), nullable=True)
    reported_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    reason: Mapped[str] = mapped_column(String(200), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class BuddyRequest(Base):
    """A 'Say hi' between two students. The chat opens once the receiver accepts.
    kind = "mentor": a fresher (fresher_id) asks a senior (senior_id) to guide them.
    kind = "peer":   a fresher asks another fresher (batchmates, D-34). Then
                     fresher_id = the one who said hi, senior_id = the one who received it.
    A senior can guide any number of freshers (D-33)."""
    __tablename__ = "buddy_requests"
    __table_args__ = (UniqueConstraint("fresher_id", "senior_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    fresher_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))   # who said hi
    senior_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))    # who received it
    kind: Mapped[str] = mapped_column(String(10), default="mentor")                       # mentor or peer
    status: Mapped[str] = mapped_column(String(10), default="pending")  # pending, accepted, declined, closed
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Message(Base):
    """A chat message inside an accepted buddy request."""
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    request_id: Mapped[int] = mapped_column(ForeignKey("buddy_requests.id", ondelete="CASCADE"))
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    body: Mapped[str] = mapped_column(Text)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Room(Base):
    """A hometown group room, one per home state (e.g. "Kerala room"), D-34.
    Only students whose home state matches can read and post."""
    __tablename__ = "rooms"

    id: Mapped[int] = mapped_column(primary_key=True)
    state: Mapped[str] = mapped_column(String(40), unique=True)
    name: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class RoomMessage(Base):
    """A message in a hometown room. Hidden after 3 reports."""
    __tablename__ = "room_messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    room_id: Mapped[int] = mapped_column(ForeignKey("rooms.id", ondelete="CASCADE"))
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    body: Mapped[str] = mapped_column(Text)
    hidden: Mapped[bool] = mapped_column(Boolean, default=False)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class RoomMessageReport(Base):
    """One report per person per room message (two-column primary key)."""
    __tablename__ = "room_message_reports"

    message_id: Mapped[int] = mapped_column(ForeignKey("room_messages.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class UnansweredQuestion(Base):
    """A question Ask SettleIn couldn't answer: seniors and faculty see these
    and can add a tip for them (the knowledge gap loop)."""
    __tablename__ = "unanswered_questions"

    id: Mapped[int] = mapped_column(primary_key=True)
    question: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(30), default="")
    asked_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class SampleQuestion(Base):
    """'Try asking...' chips on the Ask page (docs/database/data/sample_questions.csv)."""
    __tablename__ = "sample_questions"

    id: Mapped[int] = mapped_column(primary_key=True)
    question: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(30), default="")


class ClassTip(Base):
    """Mystery feature (D-30): a PES faculty member's tip on how to take their class,
    e.g. 'Bring the textbook to every class' or 'Keep a separate notebook for problems'.
    Trusted because the author proved their official name@pes.edu email."""
    __tablename__ = "class_tips"

    id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    subject: Mapped[str] = mapped_column(String(100))          # "Engineering Mechanics"
    category: Mapped[str] = mapped_column(String(30))          # Textbooks, Notebooks, Assignments...
    body: Mapped[str] = mapped_column(Text)                    # 5 to 300 characters
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


def create_tables():
    """Creates any missing tables. If the database still has the older design
    (no plan_tasks table), it is rebuilt from scratch with the new one."""
    tables = inspect(engine).get_table_names()
    if tables and "class_tips" not in tables:
        Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    # Small upgrade for databases made before D-34 (e.g. our Supabase): add the
    # buddy_requests.kind column. Existing requests become "mentor", as they were.
    columns = {c["name"] for c in inspect(engine).get_columns("buddy_requests")}
    if "kind" not in columns:
        with engine.begin() as conn:
            conn.execute(text("alter table buddy_requests add column kind varchar(10) not null default 'mentor'"))
    # D-35: users.commute_area for day scholars (empty for everyone else).
    columns = {c["name"] for c in inspect(engine).get_columns("users")}
    if "commute_area" not in columns:
        with engine.begin() as conn:
            conn.execute(text("alter table users add column commute_area varchar(60) not null default ''"))
    if engine.dialect.name == "postgresql":
        # Supabase: lock every table to the backend only. Row Level Security ON with
        # no policies = Supabase's public (anon) key can't read or write anything (A-7).
        with engine.begin() as conn:
            for table in Base.metadata.sorted_tables:
                conn.execute(text(f"alter table {table.name} enable row level security"))


def get_db():
    """FastAPI dependency: gives a route a database session and closes it afterwards.
    'yield' hands the session to the route; the code after it runs when the route is done."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
