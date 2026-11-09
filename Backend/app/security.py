# security.py: passwords, 6-digit email codes and login tokens (decision D-26).
#
#  - Passwords: stored only as a bcrypt hash (a one-way scramble). At login
#    we hash what was typed and compare; the real password is never saved.
#  - Email codes: 6 random digits, valid 10 minutes, max 5 wrong tries,
#    resend after 60 seconds. Only an HMAC (keyed hash) of the code is saved.
#  - Login tokens: a JWT (JSON Web Token), a signed note saying "this is user 7".
#    The frontend sends it with every request; if anyone changes it, the
#    signature no longer matches and we reject it.

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .db import EmailOtp, User, get_db
from .mailer import deliver, demo_mode, explain_error  # noqa: F401 (demo_mode used by other modules)

# The secret that signs tokens and code hashes. Set JWT_SECRET in .env for real use.
# The fallback below is public (it's in this file), so it's only for local testing:
# on Vercel the backend refuses to start without a real JWT_SECRET, because with the
# public fallback anyone could make their own login tokens.
if os.getenv("VERCEL") and not os.getenv("JWT_SECRET", "").strip():
    raise RuntimeError("JWT_SECRET is not set in Vercel -> Settings -> Environment Variables (use a long random value).")
SECRET = os.getenv("JWT_SECRET", "").strip() or "dev-only-secret-change-me-in-backend-env-file"
TOKEN_DAYS = 30
CODE_MINUTES = 10
MAX_ATTEMPTS = 5
RESEND_SECONDS = 60


# ---------- passwords ----------

def hash_password(password: str) -> str:
    """Returns the bcrypt hash of a password (bcrypt adds a random 'salt' itself)."""
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def check_password(password: str, password_hash: str) -> bool:
    """True if the typed password matches the stored hash."""
    return bcrypt.checkpw(password.encode(), password_hash.encode())


# ---------- login tokens (JWT) ----------

def make_token(user_id: int) -> str:
    """Returns a signed token that says which user is logged in, valid 30 days."""
    payload = {"sub": str(user_id), "exp": datetime.now(timezone.utc) + timedelta(days=TOKEN_DAYS)}
    return jwt.encode(payload, SECRET, algorithm="HS256")


# HTTPBearer reads the "Authorization: Bearer <token>" header for us.
bearer = HTTPBearer(auto_error=False)


def current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    """FastAPI dependency for routes that need login.
    Returns the logged-in User, or answers 401 if the token is missing or wrong.
    Use it in a route like: def my_route(user: User = Depends(current_user))."""
    if creds is None:
        raise HTTPException(401, "Please log in")
    try:
        payload = jwt.decode(creds.credentials, SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Your login has expired. Please log in again")
    user = db.get(User, int(payload["sub"]))
    if user is None or not user.is_verified:
        raise HTTPException(401, "Please log in")
    return user


def senior_only(user: User = Depends(current_user)) -> User:
    """Like current_user, but answers 403 to everyone except seniors."""
    if user.role != "senior":
        raise HTTPException(403, "Only seniors can do this")
    return user


def faculty_only(user: User = Depends(current_user)) -> User:
    """Like current_user, but answers 403 to everyone except PES faculty."""
    if user.role != "faculty":
        raise HTTPException(403, "Only PES faculty can do this")
    return user


# ---------- 6-digit email codes ----------

def _hash_code(user_id: int, code: str) -> str:
    """Keyed hash of a code, so a leaked database doesn't reveal codes."""
    return hmac.new(SECRET.encode(), f"{user_id}:{code}".encode(), hashlib.sha256).hexdigest()


def send_code(db: Session, user: User, force: bool = False, purpose: str = "signup") -> None:
    """Makes a new, unique 6-digit code for the user, saves only its hash and emails it.
    purpose: "signup" (prove the email) or "login" (log in with the code).
    A new code replaces any older one. Answers 429 if the last code was sent
    less than 60 seconds ago (unless force)."""
    otp = db.get(EmailOtp, user.id)
    now = datetime.now(timezone.utc)
    if otp and not force:
        last = otp.last_sent_at.replace(tzinfo=timezone.utc)  # SQLite forgets the timezone
        wait = RESEND_SECONDS - int((now - last).total_seconds())
        if wait > 0:
            raise HTTPException(429, f"Please wait {wait} seconds before asking for a new code")

    # secrets (not random) is made for security: its numbers can't be predicted.
    code = f"{secrets.randbelow(1_000_000):06d}"
    if otp is None:
        otp = EmailOtp(user_id=user.id)
        db.add(otp)
    otp.code_hash = _hash_code(user.id, code)
    otp.expires_at = now + timedelta(minutes=CODE_MINUTES)
    otp.attempts = 0
    otp.last_sent_at = now
    db.commit()
    try:
        deliver(user.email, user.name, code, purpose)
    except Exception as err:
        # Log the real reason for the team; show the student a short message.
        print(f"EMAIL FAILED for {user.email}: {explain_error(err)}", flush=True)
        raise HTTPException(502, "We couldn't send the email right now. Please try again in a minute.")


def check_code(db: Session, user: User, code: str) -> None:
    """Checks a typed code. Returns nothing if right; answers 400 with a reason if not.
    A right code is deleted so it can't be used twice."""
    otp = db.get(EmailOtp, user.id)
    if otp is None:
        raise HTTPException(400, "No code was sent. Tap 'Resend code'")
    if datetime.now(timezone.utc) > otp.expires_at.replace(tzinfo=timezone.utc):
        raise HTTPException(400, "This code has expired. Tap 'Resend code'")
    if otp.attempts >= MAX_ATTEMPTS:
        raise HTTPException(400, "Too many wrong tries. Tap 'Resend code'")
    # compare_digest takes the same time for right and wrong codes (no timing hints).
    if not hmac.compare_digest(otp.code_hash, _hash_code(user.id, code.strip())):
        otp.attempts += 1
        db.commit()
        left = MAX_ATTEMPTS - otp.attempts
        raise HTTPException(400, f"Wrong code. {left} tries left")
    db.delete(otp)
    db.commit()
