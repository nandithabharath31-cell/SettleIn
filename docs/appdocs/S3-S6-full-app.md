# Steps S3–S6 + mystery feature: the complete working app

**Date/time:** 2026-10-18, early morning (sprint)
**Owner:** Nanditha (with Claude Code); backend parts for Avani, AI for Samaira, map for Chag, UI for Anushka
**Status:** Done (Supabase connection ready; needs the team's `DATABASE_URL` to switch from the local file)

## Goal
Every feature in the prototype working end to end, using the team's database design and data in `docs/database/`, plus the hackathon's **mystery feature**: PES faculty (official `name@pes.edu` emails) giving tips on how to take their class.

## What we did
1. **Database:** rewrote `Backend/app/db.py` to follow `docs/database/01_setup.sql` (places, plan_tasks, tips with status, votes, reports, buddy_requests fresher→senior, messages, unanswered_questions, sample_questions) adapted to our own login (D-29), plus `class_tips` and faculty fields on `users` (D-30).
2. **Data:** `app/seed.py` now loads the team's CSVs from `docs/database/data/` (11 places, 17 plan tasks, 15 sample questions, 5 team tips), adds 2 transport pins, 16 senior tips, 5 faculty class tips, demo accounts for all three roles and a demo buddy chat.
3. **Supabase:** `Backend/db/supabase_schema.sql` (generated from `db.py` by `python -m app.make_supabase_sql`), PostgreSQL driver `psycopg` added. With `DATABASE_URL` set, the backend creates and fills the Supabase tables itself.
4. **APIs:** `content_routes.py` (map, plan, tips, votes, reports, class tips, home), `ask.py` (Ask SettleIn RAG), `buddy_routes.py` (Hometown Buddy + chat), `helpers.py` (safety filter, 3-vote rules, walking time).
5. **Screens (following the prototype):** Home for fresher / senior / faculty, First 7 Days, Student Map, Ask SettleIn, Senior Tips, Contribute (Help verify, Add tip, My tips), Class Tips, Hometown Buddy, Chat, Emergency Card, Faculty sign-up.
6. **Tests:** 57 API checks and 30 browser click-through checks across all three roles and phone size, all passing.

## Files created / changed
| File | Change | Why |
|------|--------|-----|
| `Backend/app/db.py` | Rewritten | Tables from `docs/database`, + faculty + class tips; Supabase URL fix-up |
| `Backend/app/seed.py` | Rewritten | Loads `docs/database/data/*.csv` + demo accounts for all roles |
| `Backend/app/helpers.py` | New | Safety filter (phone/link/UPI), tip status rules, walking time, tip JSON |
| `Backend/app/content_routes.py` | New | `/api/places`, `/api/plan`, `/api/tips/*`, `/api/class-tips`, `/api/unanswered`, `/api/home` |
| `Backend/app/ask.py` | New | `/api/ask`: emergency check → keyword retrieval → Gemini (optional) → cited answer |
| `Backend/app/buddy_routes.py` | New | `/api/buddies/*`, `/api/chats/*` |
| `Backend/app/make_supabase_sql.py`, `Backend/db/supabase_schema.sql` | New | Supabase tables as SQL (old `db/schema.sql` draft removed) |
| `Backend/app/pes.py`, `security.py`, `auth_routes.py` | Updated | Faculty email rule, `faculty_only`, `/api/auth/register-faculty`; verify/resend take SRN **or** email |
| `Backend/requirements.txt` | + `psycopg[binary]` | PostgreSQL driver for Supabase |
| `Frontend/src/App.jsx`, `App.css` | Rewritten | Shell with role-based sidebar, SOS, profile chip |
| `Frontend/src/pages/*.jsx`, `pages.css` | New | Home, Plan, MapPage, Ask, Tips, Contribute, ClassTips, Buddy, Chat, Emergency, RegisterFaculty |
| `Frontend/src/useLoad.js` | New | Small hook that loads data for a page |
| `Frontend/src/api.js` | + feature calls | One function per route |
| `Frontend/package.json` | + `leaflet`, `react-leaflet` | Student Map |

## New concepts explained
- **RAG (Ask SettleIn):** first *retrieve* the trusted tips that match the question (keywords + a synonym list: xerox → Print, chemist → Health), then let Gemini *generate* an answer using only those, with [1] citations. No match → "No verified tip yet" and the question goes to seniors/faculty. No Gemini key → it quotes the best verified tip.
- **Polling (chat):** the chat asks the backend "anything newer than message 12?" every 3 seconds.
- **Leaflet:** draws OpenStreetMap tiles and our pins; free, no API key.
- **Custom hook (`useLoad`):** a reusable function that holds the "loading → data or error" pattern so each page doesn't repeat it.

## How it works
```
React page --api.js (Bearer token)--> FastAPI route --SQLAlchemy--> SQLite file  or  Supabase PostgreSQL
                                          └─ /api/ask --(optional)--> Gemini Flash
```
Roles: **fresher** (plan, map, ask, tips, class tips, buddy), **senior** (+ Contribute, accept buddies), **faculty** (class tips, ask, map). The Emergency Card needs no login.

## How to run and test
Backend (from `Backend/`, venv active): `pip install -r requirements.txt` (new: psycopg), then `uvicorn main:app --reload --port 8001` (or 8000 if free). The first start creates `Backend/data/settlein.db` with all the data. Reset: `python -m app.seed --reset`.
Frontend (from `Frontend/`): `npm install` (new: leaflet), then `npm run dev`.

Demo logins (login page has one-click buttons):
| Role | Login | Password |
|------|-------|----------|
| Fresher Priya (Kerala, hostel) | `PES1UG26CS999` | `demo1234` |
| Senior Anjali (3rd year) | `PES1UG24CS101` | `senior1234` |
| Faculty Dr. Anitha Rao (Mechanical) | `anitharao@pes.edu` | `faculty1234` |

**Use Supabase instead of the local file:** Supabase → Project Settings → Database → Connection string → **Session pooler** URI. Put it in `Backend/.env` as `DATABASE_URL=postgresql://postgres.<project>:<db-password>@aws-...pooler.supabase.com:5432/postgres` and restart: tables are created and filled automatically. (Or paste `Backend/db/supabase_schema.sql` in the SQL Editor first.)

**Gemini (optional, step 0.3):**
1. Go to https://aistudio.google.com/apikey, sign in with a Google account, click **Create API key**, copy it (starts with `AIza`).
2. In `Backend/.env`: `GEMINI_API_KEY=AIza...` (no quotes, no spaces). Never in `.env.example`, chat or GitHub.
3. Test: `python -m app.test_gemini` (from `Backend/`, venv active) → it lists the models your key can use and prints a sample answer: "WORKS with gemini-…".
4. Restart the backend. Ask SettleIn answers now say "Written by Gemini from the sources above".
`app/gemini.py` asks Google which "flash" models the key can use (Google renames them often) and tries them in order; `GEMINI_MODEL=...` in `.env` forces one. If Gemini fails (no key, quota used up, no internet), the backend log says why and Ask SettleIn quotes the best verified tip instead, so the demo never breaks.

## Problems we hit and how we fixed them
- **Supabase: `failed to resolve host '310308@aws-0-...'`** → the database password contained `@`, which a URL reads as "password ends here". `app/db.py` now encodes the password automatically, so any password works.
- **Supabase: `invalid connection option "pgbouncer"`** → the copied URI ended with `?pgbouncer=true` (meant for other tools). `app/db.py` removes it, and turns off prepared statements so the Transaction pooler (port 6543) works too.
- **Tables made by the backend had Row Level Security off** → `create_tables()` now switches RLS on for every table in Supabase (13/13), so the public anon key can't read anything.
- **Landing page hid "Log in" on phones** → only "How it works" is hidden now.
- **Landing styles leaked into app pages** (shared class names) → landing CSS scoped under `.landing`.
- **Leaflet's default pin images break with Vite** → emoji pins drawn with `L.divIcon`.
- **The team's `01_setup.sql` uses Supabase Auth** (`auth.users`, RLS by JWT) but our login is in the backend → same tables and rules, enforced in Python; RLS on with no policies (D-29).

## What judges might ask
- **What's the mystery feature?** PES faculty sign up with their official `name@pes.edu` email (6-digit code to that inbox) and post class tips: which textbook, separate notebook, how to prepare. Students see them under Class Tips and Ask SettleIn cites them as "PES faculty".
- **Why don't faculty tips need 3 senior votes?** The verified staff email already proves who wrote it; seniors verify *student* knowledge.
- **Can a student pretend to be faculty?** No: `@stu.pes.edu` is rejected on faculty sign-up, and only a code sent to the `@pes.edu` inbox activates the account.
