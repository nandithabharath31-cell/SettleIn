# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

**SettleIn** by Team MOSAIC (PES University) is an AI companion that helps college freshers in Bengaluru settle in. It's being built for the **Mystara 2.0 hackathon (Open Innovation track)** as a 24-hour MVP. Pitch deck: `docs/SettleIn by MOSAIC– Mystara 2.0 .pptx`. Build plan and progress: `docs/PLAN.md`. Repo (private): https://github.com/nandithabharath31-cell/SettleIn_0.1, branch `main`.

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

The team lead can't be expected to spot design gaps. Catching them early is Claude's job.
- **Source of truth:** `docs/REQUIREMENTS.md` lists every promise in the pitch deck (slides + speaker notes) and the step that delivers it. Before starting a step, read the rows it touches.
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
- Ask SettleIn must answer **only from verified senior tips**, and say "no tip yet" instead of guessing (without calling Gemini). Emergency questions show the Emergency Card instead of an AI answer, and if Gemini fails the chat lists the matching tips (D-10).
- **Accounts:** register with email + SRN + password, log in with email + password (Supabase Auth, called **only by the backend**). Senior vs fresher comes from the year in the SRN (`UG26` = fresher, older = senior). Every page except the Emergency Card needs login. Passwords live only in Supabase Auth, never in our tables. See D-1 and D-17 in `docs/DECISIONS.md`.
- Never commit secrets. Keys go in `Backend/.env` (already gitignored).

## Architecture

```
React (Frontend)  --fetch-->  FastAPI (Backend)  --supabase-py-->  Supabase (PostgreSQL)
                                     |
                                     +-->  Gemini API (for Ask SettleIn)
```
The frontend **never** talks to Supabase or Gemini directly. All data goes through FastAPI, including login: the backend calls Supabase Auth and gives the frontend a session token, which the frontend sends with every request so the backend knows who is asking.

## Tech stack (actual)

| Part | Using | Note |
|------|-------|------|
| Frontend | React 19 + Vite, plain CSS (`App.css`) | Slides mention Tailwind/shadcn; we skip them to save time |
| Maps | react-leaflet + OpenStreetMap | Free, no API key |
| Backend | Python + FastAPI | `Backend/` |
| Database | Supabase (PostgreSQL) via `supabase` Python client | Schema in `Backend/db/schema.sql`, seed data in `Backend/db/seed.sql` |
| Login | Supabase Auth (email + password), through the backend | SRN stored in our `students` table |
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
```

Database: paste `Backend/db/schema.sql`, then `Backend/db/seed.sql`, into the Supabase SQL Editor.

## Structure

```
Frontend/src/
  App.jsx      # sidebar, dashboard, page switching (useState, not router yet)
  App.css      # all styles
  data/        # local data: emergency.json (permanent), plan.json (7-day plan); places come from the backend
  pages/       # one component per feature page
  api.js       # all fetch calls to the backend in one place (API_URL lives here)
Backend/
  main.py      # FastAPI app, CORS settings and routes (GET /, GET /health so far)
  db/          # schema.sql, seed.sql
docs/
  PLAN.md          # build checklist + progress log
  REQUIREMENTS.md  # every pitch-deck promise -> which step builds it
  DECISIONS.md     # design decisions (decided + open)
  appdocs/         # one doc per completed step
```

Navigation currently works through `activePage` state in `App.jsx`, with page names like `"First 7 Days"`. When a feature page is built, add a component in `src/pages/` and render it from `App.jsx` instead of the `FeaturePreview` placeholder.
