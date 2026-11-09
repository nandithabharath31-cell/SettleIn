# main.py: the SettleIn backend (FastAPI app).
# The React frontend sends requests here, and this server answers them.
# The real work lives in the "app" folder:
#   app/db.py           database tables (SQLite locally, Supabase via DATABASE_URL)
#   app/pes.py          SRN rules (fresher/senior, branch, PES email)
#   app/security.py     passwords, 6-digit codes, login tokens
#   app/auth_routes.py  /api/auth/... and /api/me (students + faculty)
#   app/content_routes.py  places, 7-day plan, senior tips, faculty class tips, home
#   app/ask.py          Ask SettleIn (RAG)
#   app/buddy_routes.py Hometown Buddy + chat
#   app/helpers.py      safety filter, 3-vote rules, walking time
#   app/seed.py         demo data
#
# Run it from the Backend folder with:
#   uvicorn main:app --reload --port 8000
# On Vercel, Backend/vercel.json builds this file with @vercel/python and sends every
# path to its "app" (works with any Framework Preset); see docs/appdocs/S8-deploy-vercel.md.
# Then open http://localhost:8000/docs to see and try every route.

import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.ask import router as ask_router
from app.auth_routes import router as auth_router
from app.buddy_routes import router as buddy_router
from app.content_routes import router as content_router
from app.db import get_db
from app.mailer import demo_mode, mode_name
from app.seed import seed_if_empty


# lifespan: code that runs once when the server starts (before the first request).
@asynccontextmanager
async def lifespan(_app):
    seed_if_empty()
    if demo_mode():
        print("Email codes: DEMO MODE (codes are printed here). Set SMTP_USER/SMTP_PASS in .env to email them.", flush=True)
    yield


# Create the app. The title and description show up on the /docs page.
app = FastAPI(
    title="SettleIn API",
    description="Backend for SettleIn by Team MOSAIC: login, senior tips, Ask SettleIn and Hometown Buddy.",
    lifespan=lifespan,
)

# CORS: browsers block a page on one address (our React app on port 5173)
# from reading answers from another address (this API on port 8000),
# unless the API says that address is allowed. This list is that permission.
# The pattern allows any port on this computer, because Vite moves to
# 5174, 5175... when 5173 is already in use. The deployed frontend's address
# (e.g. https://settlein.vercel.app) goes in ALLOWED_ORIGINS, comma-separated.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip().rstrip("/") for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add each group of routes (one file per feature in app/).
app.include_router(auth_router)
app.include_router(content_router)
app.include_router(ask_router)
app.include_router(buddy_router)


# GET /  (the "home" route)
# A quick check that the server is running.
# Takes: nothing.  Returns: a small JSON message.
@app.get("/")
def read_root():
    return {"message": "Hello from the SettleIn backend!", "status": "ok"}


# GET /api/health
# Used by the frontend to check that the backend AND the database are reachable
# (shown as "Backend online" in the top bar).
# Takes: nothing.  Returns: {"status": "ok", "database": "ok", "email": "demo", "smtp" or "outlook-oauth"}.
@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("select 1"))  # the smallest possible database question
    return {"status": "ok", "database": "ok", "email": mode_name()}
