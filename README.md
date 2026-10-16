# SettleIn

**Find your way. Find your people. Feel at home.**

An AI companion that helps college freshers find their way around, solve everyday problems and feel at home. Its answers come from tips verified by seniors.

Built by **Team MOSAIC** (PES University) for **Mystara 2.0 — Open Innovation**.

## Features
| Pillar | Feature | What it does |
|--------|---------|--------------|
| Settle | First 7 Days | Day-by-day checklist: what to do, where, what to carry |
| Settle | Student Map | Places seniors recommend near campus, plus metro and bus stops |
| Solve | Ask SettleIn | AI chat that answers only from verified senior tips |
| Solve | Emergency Card | Official emergency numbers, one tap, no login |
| Belong | Senior Tips | Seniors post tips; 3 other seniors confirm before the AI can use them |
| Belong | Hometown Buddy | Meet seniors and freshers from your home state through in-app chat |

## Tech stack
| Part | Using |
|------|-------|
| Frontend | React + Vite, plain CSS |
| Maps | React Leaflet + OpenStreetMap (free, no API key) |
| Backend | FastAPI (Python) |
| Database | Supabase (PostgreSQL) |
| AI | Google Gemini Flash |

## How the parts connect
```
React (Frontend)  --fetch-->  FastAPI (Backend)  --supabase-py-->  Supabase (PostgreSQL)
                                     |
                                     +-->  Gemini API (for Ask SettleIn)
```
The frontend never talks to Supabase or Gemini directly. All data goes through the FastAPI backend, so the secret keys stay on the server.

**What's stored where**
- **Supabase:** senior tips and their confirmations, buddies, buddy requests, chat messages (later also the 7-day plan and map places)
- **Frontend only:** the Emergency Card numbers, so they work offline and without login

## Run it locally

**Get the code** (the repo is private, so accept the collaborator invite first)
```
git clone https://github.com/nandithabharath31-cell/SettleIn_0.1.git
cd SettleIn_0.1
```

**Frontend** (needs Node.js 20.19+ or 22.12+, LTS from https://nodejs.org)
```
cd Frontend
npm install
npm run dev
```
Open http://localhost:5173

**Backend**

(needs Python 3.10+; we use 3.13)
```
cd Backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

Run the backend and the frontend in **two separate terminals**. When both are running, the app's top bar shows a green **Backend online** dot.

> 🚧 The backend is a skeleton for now (test routes `GET /` and `GET /health`). Database and AI routes are added in later steps (see [docs/PLAN.md](docs/PLAN.md)).

**Secrets:** create `Backend/.env` with these three lines. Never commit this file; it's already in `.gitignore`.
```
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_service_role_key
GEMINI_API_KEY=your_gemini_key
```
The Supabase service role key gives full access to the database, so it only ever goes in the backend, never in the frontend.

**Database (Supabase)**
1. Create a free project at https://supabase.com (step 0.6)
2. Open **SQL Editor** in the Supabase dashboard
3. Paste and run `Backend/db/schema.sql` (creates the tables), then `Backend/db/seed.sql` (adds sample data). Both files are written in steps 0.7 and 2.1.

## Docs
- [docs/PLAN.md](docs/PLAN.md): build checklist and progress log
- [docs/appdocs/](docs/appdocs/): one explainer per completed step
- [docs/TEAM_TASKS.md](docs/TEAM_TASKS.md): pre-hackathon data collection tasks

## Team
| Name | Role |
|------|------|
| B Nanditha | Team lead, Frontend |
| Avani Anand Patil | Backend |
| Samaira Rawat | AI |
| Chag Dhaarmi Nimishkumar | Maps & data |
| Anushka Anand | UI design |
