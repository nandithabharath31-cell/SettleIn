# AGENTS.md

Guidance for Codex when working in this repository. (Kept in sync with CLAUDE.md; same rules.)

## Project

**SettleIn** by Team MOSAIC (PES University) is an AI companion that helps college freshers in Bengaluru settle in. It's being built for the **Mystara 2.0 hackathon (Open Innovation track)** as a 24-hour MVP. Pitch deck: `docs/SettleIn by MOSAIC– Mystara 2.0 .pptx`. Build plan and progress: `docs/PLAN.md`. Repo (private): https://github.com/nandithabharath31-cell/SettleIn_0.1, branch `main`. We keep building in this repo during the hackathon (A-8).

Three pillars, six features:
- **Settle**: First 7 Days plan, Student Map
- **Solve**: Ask SettleIn (AI chat), Emergency Card
- **Belong**: Senior Tips, Hometown Buddy

## Who you are working with

The team lead is a **first-semester student and a beginner** (basic Python, HTML, CSS, JS, C/C++). Work accordingly:
- Go **one small step at a time**. After each step, tell them how to run and check it before moving on.
- Explain new concepts (React state, props, API, fetch, FastAPI routes, SQL tables) in plain language, briefly, the first time they appear.
- Prefer simple, readable code over clever code. No new libraries unless clearly needed. Explain why if you add one.
- After finishing a step, tick it off in `docs/PLAN.md` and add a line to its progress log.

## Design checks: required before every step

The team lead can't be expected to spot design gaps. Catching them early is Codex's job.
- **Source of truth:** `docs/REQUIREMENTS.md` lists every promise in the pitch deck (slides + speaker notes) and the step that delivers it. Before starting a step, read the rows it touches. Database work follows `docs/DATABASE.md` (approved design) exactly; any change to it needs a design note first.
- **Before building anything hard to change** (database tables, API routes, how users are identified, data flow), first show a short design note and wait for a yes:
  1. which requirements (IDs) this step touches, and any it can't keep
  2. the main decision, the options and a recommendation
  3. **what it means for later**: does a future feature (e.g. college-email login) force a redesign? Prefer designs where it's additive
  4. what is deliberately left out
- Record every decision in `docs/DECISIONS.md` (choice, why, rejected option, later impact). Don't build on an open decision.
- If the deck, PLAN.md and REQUIREMENTS.md disagree, stop and ask; never silently pick one.
- Small steps (styling, layout, copy) don't need a design note.
- After a step, update the requirement statuses it changed in `docs/REQUIREMENTS.md`.

## Documentation: required after every step

Write one Markdown file per completed step in `docs/appdocs/`, named after the step number, for example `0.4-backend-skeleton.md`. Use the matching template in `docs/appdocs/README.md` (A for code steps, B for setup steps like accounts, Supabase dashboard, running and hosting) and add the step to the index there. Never write real keys or passwords into docs. Each doc covers the goal, what was done, every file created or changed and why, the new concepts explained simply, how to run and test it, and any problems hit along the way. Write so a teammate who missed the step can understand it and explain it to a judge.

## Code comments

- **Every file** starts with a header comment saying what the file is for and how it fits into the app.
- **Every function/component/route** has a comment saying what it does, what it takes in, and what it returns or shows.
- **Line comments** go where a new concept appears (`useState`, `useEffect`, `fetch`, `async/await`, a SQL query, a Supabase call), explaining *why* and not just *what*.
- Don't comment obvious lines. The code must stay readable when shown to judges.

## Hackathon scope rules

- It's a **demo**: every feature should *work*, even if simplified. A working simple version beats a half-built complex one.
- Emergency Card: **official numbers only, never AI-generated**. It is stored **locally in the frontend** (not Supabase) so it works offline and without login. Mark any unverified number with `TODO: verify`.
- Ask SettleIn must answer **only from verified senior tips and official PES FAQs** (`official_faqs`, collected by the team with source links, labelled "Official PES FAQ"; D-20), and say "no tip yet" instead of guessing (without calling Gemini). FAQs are never turned into tips. Emergency questions show the Emergency Card instead of an AI answer, and if Gemini fails the chat lists the matching tips (D-10).
- **Accounts (D-26):** register with **SRN + a new SettleIn password** (never the PES password; we never ask for or store PES passwords); the email is always `<SRN>@stu.pes.edu` (filled in automatically) and is proven with a **6-digit code** before the account works. Log in with SRN or PES email + password. Password: 8+ characters with a letter and a number. **Our FastAPI backend** does it all: bcrypt password hash, code delivered to the student's PES Outlook inbox from a separate team mailbox (Outlook.com/Gmail, never a PES account) by SMTP, or printed in the backend console in demo mode, then a **JWT** the frontend sends as `Authorization: Bearer`. Senior vs fresher comes from the year in the SRN (`UG26` = fresher, older = senior). Every page except the Landing page and Emergency Card needs login.
- **Deploy (S8):** Vercel, two projects from this repo: `Backend` (`Backend/vercel.json`: builds `main.py` with @vercel/python, routes all paths to it; needs `DATABASE_URL`, read-only disk) and `Frontend` (`VITE_API_URL`). Backend CORS reads `ALLOWED_ORIGINS`. Guide: `docs/appdocs/S8-deploy-vercel.md`.
- **Code login (D-31):** main login = "Email me a code" for `<SRN>@stu.pes.edu` / `name@pes.edu` (`POST /api/auth/login-code` → `POST /api/auth/verify`, which ALWAYS checks the code). Codes are sent from a team Outlook.com mailbox via Microsoft OAuth2 (`app/mailer.py`, one-time `python -m app.outlook_setup`); demo mode prints them. Password login stays as backup.
- **Faculty (D-30, mystery feature):** PES staff sign up with `name@pes.edu` (no spaces; `@stu.pes.edu` rejected) + 6-digit code + new SettleIn password; they post class tips (live without senior votes), shown under Class Tips and cited by Ask SettleIn as "PES faculty".
- **Database (D-29):** follows `docs/database/` (tables + CSV data), adapted in `Backend/app/db.py`; Supabase SQL in `Backend/db/supabase_schema.sql` (regenerate with `python -m app.make_supabase_sql`).
- **Prototype (D-28):** before building any screen, open `docs/PROTOTYPE.md` (Figma link, screen → step table, colours) and match it. The final 3-hour sprint plan is steps S0–S7 in `docs/PLAN.md`; the Project Explanation PDF describes the finished app.
- **Tip locations:** seniors pick an existing place, drop/drag a pin, or use their current location (within 2 km of campus); new pins show on the map only after the tip is Verified (D-21).
- Never commit secrets. Keys go in `Backend/.env` (already gitignored).

## Architecture

```
React (Frontend)  --fetch-->  FastAPI (Backend)  --supabase-py-->  Supabase (PostgreSQL)
                                     |
                                     +-->  Gemini API (for Ask SettleIn)
```
The frontend **never** talks to Supabase or Gemini directly. All data goes through FastAPI, including login: the backend checks the password and the 6-digit code itself and gives the frontend a JWT token, which the frontend sends with every request so the backend knows who is asking.

## Tech stack (actual)

| Part | Using | Note |
|------|-------|------|
| Frontend | React 19 + Vite, plain CSS (`App.css`, `pages/*.css`); navy/amber theme from the prototype (D-28) | Slides mention Tailwind/shadcn; we skip them to save time |
| Maps | react-leaflet + OpenStreetMap | Free, no API key |
| Backend | Python + FastAPI | `Backend/` |
| Login | Own backend auth: `<SRN>@stu.pes.edu` + password (bcrypt), 6-digit email code (SMTP or console demo mode), JWT tokens (`pyjwt`) | D-26 |
| Database access | SQLAlchemy: SQLite file locally, Supabase PostgreSQL when `DATABASE_URL` is set | D-26 |
| AI | Google Gemini Flash API | |

`Backend/.env` holds (template with names only: `Backend/.env.example`, which is committed):
```
SUPABASE_URL=...        # https://<project-id>.supabase.co (project "settlein", Mumbai, free tier)
SUPABASE_KEY=...        # Supabase secret key (sb_secret_..., legacy: service_role): backend only, never in frontend
GEMINI_API_KEY=...
```

## Commands

Frontend (from `Frontend/`):
```
npm install      # first time only
npm run dev      # start dev server -> http://localhost:5173
npm run lint
npm run build
```

Backend (from `Backend/`):
```
python -m venv .venv
.venv\Scripts\activate                 # Windows
pip install -r requirements.txt
uvicorn main:app --reload --port 8000  # API -> http://localhost:8000/docs
python -m app.seed --reset             # wipe and refill the demo data
python -m app.test_email <address>     # check real email sending (needs SMTP_USER/SMTP_PASS)
python -m app.test_gemini              # check the Gemini key + which model answers
python -m app.outlook_setup            # one-time Microsoft sign-in for the team Outlook mailbox
```
Port 8000 taken (`WinError 10013`, e.g. another SettleIn copy is running)? Use `--port 8001` and put `VITE_API_URL=http://localhost:8001` in `Frontend/.env.local`.
Demo logins (pre-verified): fresher `PES1UG26CS999` / `demo1234`, senior `PES1UG24CS101` / `senior1234`. With no `SMTP_USER`/`SMTP_PASS` in `.env`, sign-up codes are printed in the backend terminal (demo mode).

Database: tables are created by `Backend/app/db.py` on startup and filled by `Backend/app/seed.py` (D-26). `Backend/db/schema.sql` is an old draft, not used.

## Structure

```
Frontend/src/
  App.jsx      # sidebar, top bar (profile chip, log out), page switching + login guard (useState, not router)
  App.css      # app styles (pages have their own .css next to them)
  pes.js       # SRN rules for live badges (backend re-checks)
  data/        # local data: emergency.json (permanent), plan.json (7-day plan); places come from the backend
  pages/       # Landing, Login, Register, RegisterFaculty, Verify, Home, Plan, MapPage, Ask, Tips,
               # Contribute, ClassTips, Buddy, Chat, Emergency (+ pages.css)
  api.js       # all fetch calls to the backend; adds the login token; API_URL (or VITE_API_URL)
Backend/
  main.py      # FastAPI app: CORS, startup (create tables + seed), includes the routers
  app/         # db.py (tables), pes.py (SRN + faculty email rules), security.py (passwords, codes, tokens),
               # auth_routes.py, content_routes.py (map, plan, tips, class tips, home), ask.py (RAG),
               # buddy_routes.py (buddy + chat), helpers.py, seed.py (loads docs/database/data), make_supabase_sql.py
  db/          # supabase_schema.sql (generated)
docs/
  PLAN.md          # build checklist + progress log
  REQUIREMENTS.md  # every pitch-deck promise -> which step builds it
  DECISIONS.md     # design decisions (decided + open)
  DATABASE.md      # approved database design (8 tables, 3 views, rules)
  IDEATHON.md      # ideathon brief for judges (architecture, diagrams, demo script)
  appdocs/         # one doc per completed step
```

Navigation currently works through `activePage` state in `App.jsx`, with page names like `"First 7 Days"`. When a feature page is built, add a component in `src/pages/` and render it from `App.jsx` instead of the `FeaturePreview` placeholder.
