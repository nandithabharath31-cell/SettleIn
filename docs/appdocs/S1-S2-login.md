# Steps S1 + S2: Database, demo data and authenticated login

**Date/time:** 2026-10-17, evening (sprint)
**Owner:** Avani (backend) + Nanditha (frontend), built with Claude Code
**Status:** Done

## Goal
Real accounts that only PES students can create: register with the SRN, prove the college email with a 6-digit code, then log in. Every page except the Landing page and the Emergency Card needs login. Prototype screens 01–04 ([PROTOTYPE.md](../PROTOTYPE.md)); decision D-26.

## What we did
1. Added 5 backend libraries (`sqlalchemy`, `bcrypt`, `pyjwt`, `python-dotenv`, `httpx`) and created `Backend/.venv`.
2. Wrote the database tables in Python (`app/db.py`): users, email codes, places, tips, votes, reports, plan progress, buddy requests, messages. All later steps use these tables.
3. Wrote the demo data (`app/seed.py`): 2 freshers and 4 seniors, 12 sample places, 15 tips (13 already verified by 3 seniors; 2 waiting for votes so the senior demo can verify one).
4. Wrote the SRN rules (`app/pes.py`), password/code/token helpers (`app/security.py`) and the login routes (`app/auth_routes.py`).
5. Built the Login, Register and Verify pages, plus a profile chip with Log out in the top bar.
6. Tested 18 API cases and a full browser click-through (register → code → Home → refresh → log out → senior login → wrong password).

## Files created / changed
| File | Change | Why |
|------|--------|-----|
| `Backend/requirements.txt` | +5 libraries | Database, passwords, tokens, `.env`, Gemini calls later |
| `Backend/app/__init__.py` | New | Loads `Backend/.env` before anything else |
| `Backend/app/db.py` | New | All tables; SQLite file or Supabase via `DATABASE_URL` |
| `Backend/app/pes.py` | New | SRN → role, year, branch, campus, email; password rule |
| `Backend/app/security.py` | New | bcrypt hashes, 6-digit codes, JWT tokens, `current_user` / `senior_only` |
| `Backend/app/auth_routes.py` | New | `/api/auth/register`, `/verify`, `/resend`, `/login`, `GET/PUT /api/me` |
| `Backend/app/seed.py` | New | Demo data; `python -m app.seed --reset` |
| `Backend/main.py` | Rewritten | Creates tables + seeds on start; `/api/health` checks the database; CORS for any localhost port |
| `Backend/.env.example` | Updated | `JWT_SECRET`, `SMTP_USER`, `SMTP_PASS`, `DATABASE_URL` |
| `.gitignore` | +`Backend/data/` | The local database file is never committed |
| `Frontend/src/api.js` | Rewritten | `apiFetch` adds the token; register / verify / resend / login / getMe / logout; `VITE_API_URL` setting |
| `Frontend/src/pes.js` | New | Same SRN rules in JavaScript, for the live badges |
| `Frontend/src/pages/AuthLayout.jsx`, `Login.jsx`, `Register.jsx`, `Verify.jsx`, `Auth.css` | New | The three login screens |
| `Frontend/src/App.jsx`, `App.css` | Updated | `user` state, login-only pages, profile chip, Log out |

## New concepts explained
- **Password hash (bcrypt):** a one-way scramble. We store `$2b$12$...`, never the password. At login we scramble what was typed and compare.
- **6-digit code:** proves the student can open `<SRN>@stu.pes.edu`, so nobody can sign up with someone else's SRN. Valid 10 minutes, 5 wrong tries, resend after 60 s. We only store a keyed hash (HMAC) of it.
- **JWT (login token):** a signed note saying "this is user 7, valid 30 days". The browser keeps it in `localStorage` and sends `Authorization: Bearer <token>` with every request. If anyone edits it, the signature check fails.
- **FastAPI dependency (`Depends(current_user)`):** a function FastAPI runs before a route. It reads the token and gives the route the logged-in user, or answers 401. `senior_only` answers 403 to freshers.
- **SQLAlchemy:** describes tables as Python classes and creates them for us. Works with SQLite now and Supabase PostgreSQL later.
- **Demo mode:** with no email account in `.env`, the code is printed in the backend terminal instead of emailed. The code check itself still runs.

## How it works
```
Register page --POST /api/auth/register--> FastAPI: check SRN + password, save user (inactive), make code
                                                    -> email it (or print it in demo mode)
Verify page   --POST /api/auth/verify-->   right code -> user active -> JWT token -> browser localStorage
Any page      --GET /api/me (Bearer token)--> FastAPI checks the token -> profile
```
Role, year and branch come only from the SRN, so a fresher can't make themselves a senior.

## How to run and test
Backend (first time: `python -m venv .venv`, `.venv\Scripts\activate`, `pip install -r requirements.txt`; copy `.env.example` to `.env` and put a long random value in `JWT_SECRET`):
```
cd Backend
.venv\Scripts\activate
uvicorn main:app --reload --port 8000
```
Frontend: `cd Frontend` → `npm run dev` → http://localhost:5173.

> If another SettleIn copy is already running on port 8000 or 5173, stop it first (Ctrl+C in its terminal), or this app talks to the wrong backend.

Test:
1. Landing → **I'm a fresher** → fill in the form with SRN `PES1UG26CS000` and a **new SettleIn password** (not the PES password): badges *Fresher · 1st year · CSE (Core) · RR campus* appear, email fills in.
2. **Send code** → look in the backend terminal for `SettleIn DEMO MODE: code for ... is 123456` → type it → you land on Home with "Nanditha · Fresher".
3. Refresh: still logged in. **Log out** → Landing.
4. Log in → click **Anjali · Senior** → "Anjali · Senior · 3rd year".
5. Try a wrong password, a wrong code, or an SRN like `PES1UG27CS001`: each shows a clear message.
6. Real emails: put the team Gmail and a Google **app password** in `SMTP_USER` / `SMTP_PASS` in `Backend/.env` and restart.

## How the code reaches the student (no PES passwords anywhere)
```
Student types SRN + a NEW SettleIn password  (never their PES password)
        │
        ▼
Backend saves a bcrypt hash of the SettleIn password, makes a 6-digit code
        │  sent FROM a separate team mailbox (Outlook.com or Gmail)
        ▼
Student's PES Outlook inbox  <SRN>@stu.pes.edu   ← proves they own this SRN
        │  student types the code on the Verify page
        ▼
Backend checks it → account active → logged in
```
- The **student's PES password is never asked for** and never stored. The Register page says "Create a SettleIn password. Never use your PES password here."
- The **sending mailbox is never a PES account**: the backend refuses an `@...pes.edu` `SMTP_USER`, so nobody's real PES password ends up in `.env`.

## Turn on real emails (about 10 minutes, once)
Until this is done the app is in **demo mode**: every check runs, but the 6-digit code is printed in the backend terminal instead of being emailed.

### Option A: team Outlook.com mailbox
1. Create a **new** free Microsoft account just for the app at https://outlook.live.com (e.g. `settlein.mosaic@outlook.com`) with its **own new password**. Don't use anyone's PES or personal account.
2. Turn on two-step verification on it and create an **app password** (account.microsoft.com → Security → Advanced security options → App passwords), if that option is offered.
3. In `Backend/.env` (never in `.env.example`, never in chat or the repo):
   ```
   SMTP_USER=settlein.mosaic@outlook.com
   SMTP_PASS=<the app password, or the new account's password>
   ```
   The backend sends through **smtp.office365.com, port 587, STARTTLS** by itself.
4. Test: `python -m app.test_email <a teammate's SRN>@stu.pes.edu` (from `Backend/`, venv active).
   - **"Sent!"** → restart the backend; codes now arrive in students' PES Outlook (check **Junk** the first time).
   - **"Outlook.com refused the password login"** or **"SMTP AUTH is switched off"** → Microsoft now often requires its token login for personal accounts, which we can't set up in time. Use Option B.

### Option B (most reliable): team Gmail mailbox
1. Create a **new** team Gmail (e.g. `settlein.mosaic@gmail.com`) with its own password.
2. Google Account → **Security** → turn on **2-Step Verification**.
3. Google Account → search **"App passwords"** → create one called `SettleIn` → copy the **16-letter password** (shown once).
4. In `Backend/.env`:
   ```
   SMTP_USER=settlein.mosaic@gmail.com
   SMTP_PASS=abcdefghijklmnop        # the 16 letters, no spaces
   ```
5. Test with `python -m app.test_email <a teammate's SRN>@stu.pes.edu` → "Sent!" → the code arrives in the student's **PES Outlook** inbox (check **Junk**).

After either option: restart the backend. The DEMO MODE line disappears and `/api/health` shows `"email": "smtp"`. Then register a teammate's real SRN in the app and check the code arrives.

| Secret | Where it lives | Who has it |
|--------|----------------|------------|
| `JWT_SECRET` | `Backend/.env` | each laptop makes its own long random value |
| `SMTP_USER`, `SMTP_PASS` | `Backend/.env` on the demo laptop only | the team mailbox's password, shared privately; never in the repo or chat groups. Never a PES password |

**If emails land in Junk or arrive late at the event:** demo with the pre-verified demo accounts, or switch back to demo mode (empty `SMTP_PASS`) and show the code in the terminal. The code check itself is never switched off.

## Problems we hit and how we fixed them
- **`[WinError 10013] An attempt was made to access a socket...` when starting uvicorn:** port 8000 is already used by another program (on Nanditha's laptop, another SettleIn backend). Fix: run ours on 8001 (`uvicorn main:app --reload --port 8001`) and create `Frontend/.env.local` with `VITE_API_URL=http://localhost:8001` (not committed; restart `npm run dev` after creating it). Or stop the other program and use 8000.
- **Ports already in use:** another SettleIn app was running on 8000 and 5173. The frontend can now point at any backend with `VITE_API_URL`, and the backend accepts any localhost port.
- **Short token secret warning:** the built-in fallback secret was made longer; the real one goes in `.env` as `JWT_SECRET`.

## What judges might ask
- **How do you know someone is really a PES senior?** The SRN's year decides the role, and the 6-digit code proves they own that SRN's `@stu.pes.edu` inbox.
- **Where are passwords stored?** Nowhere. Only a bcrypt hash.
- **What if email fails at the event?** Demo mode prints the code in the server console, and the demo accounts are already verified. The code check is never switched off.
