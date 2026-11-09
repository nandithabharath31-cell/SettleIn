# auth_routes.py: register, verify the 6-digit code, log in, and "who am I".
# All routes start with /api. The flow (decision D-26):
#   1. POST /api/auth/register  -> account saved, NOT active yet; code emailed
#   2. POST /api/auth/verify    -> right code -> account active -> login token
#   3. POST /api/auth/login     -> SRN or PES email + password -> login token
#   4. GET  /api/me             -> the logged-in student's profile

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .db import User, get_db
from .helpers import check_safe_text
from .pes import FACULTY_EMAIL, check_password_rule, parse_faculty_email, parse_srn
from .security import (
    check_code, check_password, current_user, demo_mode, hash_password,
    make_token, send_code,
)

# APIRouter is a group of routes; main.py adds this group to the app.
router = APIRouter(prefix="/api")


# Pydantic models describe the JSON a route expects. FastAPI checks it for us
# and answers 422 if a field is missing or the wrong type.
class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    srn: str
    password: str
    stay: str = "hostel"          # "hostel", "pg" or "day" (day scholar: lives at home / with family)
    commute_area: str = Field(default="", max_length=60)   # day scholars: area they travel from (optional)
    home_state: str = ""
    languages: str = ""           # e.g. "Malayalam, English"
    buddy_opt_in: bool = True


class FacultyRegisterIn(BaseModel):
    """Mystery feature (D-30): PES staff sign up with their official name@pes.edu email."""
    name: str = Field(min_length=2, max_length=80)
    email: str
    password: str
    department: str = Field(min_length=2, max_length=80)
    subjects: str = Field(min_length=2, max_length=200)   # e.g. "Engineering Mechanics, Statics"


class VerifyIn(BaseModel):
    login: str                    # the SRN (students) or the email (faculty) that signed up
    code: str


class LoginOnlyIn(BaseModel):
    login: str


class EmailIn(BaseModel):
    email: str                    # <SRN>@stu.pes.edu (students) or name@pes.edu (faculty)


class LoginIn(BaseModel):
    login: str                    # SRN or PES email
    password: str


class ProfileIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    stay: str = "hostel"
    commute_area: str = Field(default="", max_length=60)
    home_state: str = ""
    languages: str = ""
    buddy_opt_in: bool = True
    department: str = Field(default="", max_length=80)    # faculty only
    subjects: str = Field(default="", max_length=200)     # faculty only


STAYS = ("hostel", "pg", "day")   # day = day scholar (lives at home or with family), D-35


def user_json(user: User) -> dict:
    """The profile we send to the frontend (never the password hash)."""
    return {
        "id": user.id,
        "name": user.name,
        "srn": user.srn,
        "email": user.email,
        "role": user.role,
        "year_of_study": user.year_of_study,
        "branch": user.branch,
        "campus": user.campus,
        "stay": user.stay,
        "commute_area": user.commute_area,
        "home_state": user.home_state,
        "languages": user.languages,
        "buddy_opt_in": user.buddy_opt_in,
        "department": user.department,
        "subjects": user.subjects,
    }


def find_by_srn(db: Session, srn: str) -> User | None:
    """Looks up a user by SRN (any case)."""
    return db.scalar(select(User).where(User.srn == srn.strip().upper()))


def find_by_login(db: Session, value: str) -> User | None:
    """Looks up a user by SRN or email (any case)."""
    value = value.strip()
    return db.scalar(select(User).where(or_(User.srn == value.upper(), User.email == value.lower())))


# POST /api/auth/register
# Takes: name, SRN, password and profile fields.
# Returns: {email, demo_mode}. The account stays inactive until the code is entered.
@router.post("/auth/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    try:
        info = parse_srn(data.srn)
        check_password_rule(data.password)
    except ValueError as err:
        raise HTTPException(400, str(err))
    if data.stay not in STAYS:
        raise HTTPException(400, "Choose hostel, PG or day scholar")
    check_safe_text(data.commute_area)

    user = find_by_srn(db, info["srn"])
    if user and user.is_verified:
        raise HTTPException(409, "This SRN already has an account. Please log in")
    if user is None:
        user = User(srn=info["srn"], email=info["email"])
        db.add(user)
    # Signing up again before verifying just updates the details and sends a new code.
    user.name = data.name.strip()
    user.password_hash = hash_password(data.password)
    user.role = info["role"]
    user.year_of_study = info["year_of_study"]
    user.branch = info["branch"]
    user.campus = info["campus"]
    user.stay = data.stay
    user.commute_area = data.commute_area.strip() if data.stay == "day" else ""
    user.home_state = data.home_state.strip()
    user.languages = data.languages.strip()
    user.buddy_opt_in = data.buddy_opt_in
    user.is_verified = False
    db.commit()

    send_code(db, user, force=True)
    return {"email": user.email, "demo_mode": demo_mode()}


# POST /api/auth/register-faculty  (mystery feature, D-30)
# Takes: name, official name@pes.edu email, a NEW SettleIn password, department, subjects.
# Returns: {email, demo_mode}. The code goes to the staff email; the account works after it.
@router.post("/auth/register-faculty")
def register_faculty(data: FacultyRegisterIn, db: Session = Depends(get_db)):
    try:
        email = parse_faculty_email(data.email)
        check_password_rule(data.password)
    except ValueError as err:
        raise HTTPException(400, str(err))

    user = db.scalar(select(User).where(User.email == email))
    if user and user.is_verified:
        raise HTTPException(409, "This email already has an account. Please log in")
    if user is None:
        user = User(email=email, srn=None)
        db.add(user)
    user.name = data.name.strip()
    user.password_hash = hash_password(data.password)
    user.role = "faculty"
    user.year_of_study = None
    user.department = data.department.strip()
    user.subjects = data.subjects.strip()
    user.branch = ""
    user.buddy_opt_in = False        # faculty don't take part in Hometown Buddy
    user.is_verified = False
    db.commit()

    send_code(db, user, force=True)
    return {"email": user.email, "demo_mode": demo_mode()}


# POST /api/auth/login-code
# "Log in with a code": takes {email} (<SRN>@stu.pes.edu or name@pes.edu) and emails
# a new 6-digit code to that Outlook inbox. The student then calls /api/auth/verify
# with {login: email, code}. Returns {email, demo_mode}.
# No account yet -> 404 {"code": "no_account", "kind": "student" or "faculty", ...}
# so the app can open the right sign-up page with the email/SRN filled in.
@router.post("/auth/login-code")
def login_code(data: EmailIn, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    if email.endswith("@stu.pes.edu"):
        try:
            info = parse_srn(email.removesuffix("@stu.pes.edu"))
        except ValueError as err:
            raise HTTPException(400, f"That doesn't look like a PES student email: {err}")
        kind, extra = "student", {"srn": info["srn"]}
    elif FACULTY_EMAIL.match(email):
        kind, extra = "faculty", {"email": email}
    else:
        raise HTTPException(400, "Use your PES email: <SRN>@stu.pes.edu (students) or name@pes.edu (faculty)")

    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        raise HTTPException(404, {"code": "no_account", "kind": kind, **extra})
    # Unverified accounts: the same code also activates them.
    send_code(db, user, purpose="login" if user.is_verified else "signup")
    return {"email": user.email, "demo_mode": demo_mode()}


# POST /api/auth/verify
# Takes: {login: SRN or email, code}. Returns: {token, user}. Used after sign-up
# (activates the account) and for "log in with a code".
@router.post("/auth/verify")
def verify(data: VerifyIn, db: Session = Depends(get_db)):
    user = find_by_login(db, data.login)
    if user is None:
        raise HTTPException(404, "No sign-up found")
    # ALWAYS check the code, also for accounts that are already verified
    # (that's how "log in with a code" works). Without this, anyone who knew
    # an SRN could get a login token.
    check_code(db, user, data.code)
    if not user.is_verified:
        user.is_verified = True          # first code proves the email: account activated
        db.commit()
    return {"token": make_token(user.id), "user": user_json(user)}


# POST /api/auth/resend
# Takes: SRN or faculty email.  Returns: {email, demo_mode}. Sends a new code (once every 60 s).
@router.post("/auth/resend")
def resend(data: LoginOnlyIn, db: Session = Depends(get_db)):
    user = find_by_login(db, data.login)
    if user is None or user.is_verified:
        raise HTTPException(400, "Nothing to verify for this account")
    send_code(db, user)
    return {"email": user.email, "demo_mode": demo_mode()}


# POST /api/auth/login
# Takes: SRN or PES email + password.  Returns: {token, user}.
# An account that hasn't entered its code yet gets 403 "not_verified".
@router.post("/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    value = data.login.strip()
    user = db.scalar(select(User).where(or_(User.srn == value.upper(), User.email == value.lower())))
    if user is None or not check_password(data.password, user.password_hash):
        raise HTTPException(401, "Wrong SRN/email or password")
    if not user.is_verified:
        raise HTTPException(403, {"code": "not_verified", "login": user.srn or user.email, "email": user.email})
    return {"token": make_token(user.id), "user": user_json(user)}


# GET /api/me
# Needs login.  Returns: the logged-in student's profile.
@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_json(user)


# PUT /api/me  ("Edit my details")
# Needs login. Students: name, stay (hostel / PG / day scholar), travel area, home state,
# languages, buddy opt-in. Faculty: name, department, subjects.
# Role, year, branch, SRN and email can't be changed here.
@router.put("/me")
def update_me(data: ProfileIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    check_safe_text(f"{data.name} {data.commute_area} {data.department} {data.subjects}")
    user.name = data.name.strip()
    if user.role == "faculty":
        if data.department.strip():
            user.department = data.department.strip()
        if data.subjects.strip():
            user.subjects = data.subjects.strip()
        db.commit()
        return user_json(user)
    if data.stay not in STAYS:
        raise HTTPException(400, "Choose hostel, PG or day scholar")
    user.stay = data.stay
    user.commute_area = data.commute_area.strip() if data.stay == "day" else ""
    user.home_state = data.home_state.strip()
    user.languages = data.languages.strip()
    user.buddy_opt_in = data.buddy_opt_in
    db.commit()
    return user_json(user)
