# SettleIn

**Find your way. Find your people. Feel at home.**

An AI companion that helps college freshers find their way around, solve everyday problems and feel at home. Its answers come from tips verified by seniors.

Built by **Team MOSAIC** (PES University) for **Mystara 2.0 — Open Innovation**.

## Features
| Pillar | Feature | What it does |
|--------|---------|--------------|
| Settle | First 7 Days | Day-by-day checklist: what to do, where, what to carry |
| Settle | Student Map | Places seniors recommend near campus, plus metro and bus stops |
| Solve | Ask SettleIn | AI chat that answers only from verified senior tips and official PES FAQs |
| Solve | Emergency Card | Official emergency numbers, one tap, no login |
| Belong | Senior Tips | Seniors post tips; 3 other seniors confirm before the AI can use them; everyone can rate tips 👍/👎 (Top rated / Newest) |
| Belong | Hometown Buddy | Senior mentors, batchmates (fresher ↔ fresher) with filters by state, language, branch and hostel/PG, and a group room for your home state; all chat stays in the app |
| ✨ New | Class Tips (mystery feature) | PES faculty, verified by their official `name@pes.edu` email, tell freshers how to take their class |

**Accounts (fully authenticated, D-26):** students register with their **SRN and a new SettleIn password** (never their PES password). Their PES email `<SRN>@stu.pes.edu` is filled in automatically and must be proven with a **6-digit code** before the account works. Passwords are stored only as bcrypt hashes; after login the backend gives the browser a signed token (JWT). The year in the SRN tells the app who is a senior; seniors also get a **Contribute** tab to post and verify tips. Only the landing page and the Emergency Card work without logging in.

**Design:** every screen follows our Figma prototype, see [docs/PROTOTYPE.md](docs/PROTOTYPE.md).

## Tech stack
| Part | Using |
|------|-------|
| Frontend | React + Vite, plain CSS (navy/amber theme from the prototype) |
| Maps | React Leaflet + OpenStreetMap (free, no API key) |
| Backend | FastAPI (Python) |
| Database | SQLAlchemy: a local SQLite file by default, Supabase PostgreSQL when `DATABASE_URL` is set (design: `docs/database/`, SQL: `Backend/db/supabase_schema.sql`) |
| Login | Our FastAPI backend: SRN/PES email + password (bcrypt), 6-digit email code, JWT tokens |
| AI | Google Gemini Flash |

## How the parts connect
```
React (Frontend)  --fetch + login token-->  FastAPI (Backend)  --SQLAlchemy-->  SQLite file / Supabase PostgreSQL
                                                   |
                                                   +-->  Gmail SMTP (6-digit codes)
                                                   +-->  Gemini API (Ask SettleIn)
```
The frontend never talks to the database, email or Gemini directly. Everything goes through the FastAPI backend, so the secret keys stay on the server.

**What's stored where**
- **Database:** student accounts (password hashes only), email codes (hashed), senior tips and votes, map places, 7-day progress, buddy requests, chat messages
- **Frontend only:** the Emergency Card numbers (so they work offline and without login)
- **Browser:** the login token (`localStorage`)

## Run it locally

**Get the code** (the repo is private, so accept the collaborator invite first)
```
git clone https://github.com/nandithabharath31-cell/SettleIn_0.1.git
cd SettleIn_0.1
```

**Backend** (needs Python 3.10+; we use 3.13). First time:
```
cd Backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env          # then put a long random value in JWT_SECRET
```
Every time:
```
cd Backend
.venv\Scripts\activate
uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs. The first start creates the database (`Backend/data/settlein.db`) and fills it with demo data. Reset it with `python -m app.seed --reset`.

**Frontend** (needs Node.js 20.19+ or 22.12+), in a **second terminal**:
```
cd Frontend
npm install        # first time only
npm run dev
```
Open the `Local:` address it prints (usually http://localhost:5173). The top bar shows **Backend online** when both are running.

> **Port 8000 already in use?** (`[WinError 10013]`) Another program is using it. Run the backend with `--port 8001` and create `Frontend/.env.local` containing `VITE_API_URL=http://localhost:8001`, then restart `npm run dev`.

**Demo logins** (already verified, no code needed)
| Who | SRN | Password |
|-----|-----|----------|
| Priya, fresher (Kerala, hostel) | `PES1UG26CS999` | `demo1234` |
| Anjali, senior, 3rd year (Kerala) | `PES1UG24CS101` | `senior1234` |
| Dr. Anitha Rao, faculty (Mechanical) | `anitharao@pes.edu` | `faculty1234` |

**Supabase:** put the Session pooler URI in `Backend/.env` as `DATABASE_URL` and restart; the tables are created and filled automatically. Details: [docs/appdocs/S3-S6-full-app.md](docs/appdocs/S3-S6-full-app.md). Demo script: [docs/DEMO.md](docs/DEMO.md).

**Log in with a code:** the Login page's "Email me a code" sends a 6-digit code to `<SRN>@stu.pes.edu` or `name@pes.edu` (from a team Outlook.com mailbox with Microsoft sign-in; setup: [docs/appdocs/S7-otp-login.md](docs/appdocs/S7-otp-login.md)).

**Email codes:** with `SMTP_USER` / `SMTP_PASS` empty in `Backend/.env`, the app runs in **demo mode** and prints each code in the backend terminal. To email real codes to students' PES Outlook inboxes, the backend sends from a **separate team mailbox** (Outlook.com or Gmail, never a PES account or password), see "Turn on real emails" in [docs/appdocs/S1-S2-login.md](docs/appdocs/S1-S2-login.md), then test with `python -m app.test_email <your PES email>`.

**Gemini:** free key from https://aistudio.google.com/apikey → `GEMINI_API_KEY=` in `Backend/.env` → test with `python -m app.test_gemini`. Without a key, Ask SettleIn quotes the best verified tip.

**Secrets** (`Backend/.env`, never committed; names only in `.env.example`): `JWT_SECRET`, `SMTP_USER`, `SMTP_PASS`, `DATABASE_URL` (optional, Supabase), `GEMINI_API_KEY`.

## Deploy (Vercel)
Two Vercel projects from this repo: **Backend** (root `Backend`, built by `Backend/vercel.json`, env vars `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `SMTP_USER`, `SMTP_PASS`, `ALLOWED_ORIGINS`) and **Frontend** (root `Frontend`, preset Vite, env var `VITE_API_URL`). Step by step: [docs/appdocs/S8-deploy-vercel.md](docs/appdocs/S8-deploy-vercel.md).

## Docs
- [docs/PLAN.md](docs/PLAN.md): 3-hour sprint plan (S0–S7), checklist and progress log
- [docs/PROTOTYPE.md](docs/PROTOTYPE.md): Figma prototype link and which step builds each screen
- [docs/SettleIn_Project_Explanation.pdf](docs/SettleIn_Project_Explanation.pdf): how the finished app works
- [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md): every promise in the pitch deck and which step builds it
- [docs/DATABASE.md](docs/DATABASE.md): earlier Supabase database design (the tables in use are in `Backend/app/db.py`, D-26)
- [docs/IDEATHON.md](docs/IDEATHON.md): ideathon brief for judges (architecture, diagrams, demo script)
- [docs/DECISIONS.md](docs/DECISIONS.md): design decisions and why we made them
- [docs/appdocs/](docs/appdocs/): one explainer per completed step
- [docs/TEAM_TASKS.md](docs/TEAM_TASKS.md): pre-hackathon data collection tasks

## Team
| Name | Role |
|------|------|
| B Nanditha | Team lead, Backend |
| Anushka Anand | Backend |
| Avani Anand Patil | Frontend |
| Samaira Rawat | AI |
| Chag Dhaarmi Nimishkumar | Maps & data |
