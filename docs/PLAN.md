# SettleIn Build Plan

Tick `[x]` as each step is done. Each step is small, and you test it before moving on.
After each step, write its doc in `docs/appdocs/` (see the template there).
Order: **setup → accounts → quick visible features → tips and AI → buddies → polish**, so there's always something to demo.

Before each step, check it against [REQUIREMENTS.md](REQUIREMENTS.md) (every pitch-deck promise) and [DECISIONS.md](DECISIONS.md) (design choices). Don't build on an open decision. Requirement IDs and decision numbers are shown in brackets.

Owners from the team slide: **N** = Nanditha (lead/frontend), **A** = Avani (backend), **S** = Samaira (AI), **C** = Chag (maps & data), **AA** = Anushka (UI). Owners of existing steps are unchanged (D-16); owners marked *proposed* are for new steps and can be changed.

> **Revised 2026-10-17** after the pitch-deck audit: registration/login moved into the first phase (D-1), onboarding made core (D-3), places moved into Supabase early (D-7), and the deck's rules for tips, buddies and the Emergency Card added. Old step numbers 1.x–4.x have changed.

---

## Phase 0: Setup

- [x] 0.0 Walkthrough of the existing frontend code (understand what ChatGPT generated) (N)
- [ ] 0.1 Everyone can run the frontend: `cd Frontend` → `npm install` → `npm run dev` (N). *Works on N's laptop; teammates confirm after 0.2*
- [ ] 0.2 `git init`, first commit, push to a GitHub repo, add teammates (N). *Pushed to https://github.com/nandithabharath31-cell/SettleIn_0.1 (private); teammates still to be added*
- [ ] 0.3 Get a free Gemini API key from Google AI Studio (S). *Waiting on Samaira; needed by step 3.5*
- [x] 0.4 Backend skeleton: FastAPI "hello" route running at `localhost:8000/docs` (A)
- [x] 0.5 Frontend calls the backend once (prove they talk to each other) (N + A)
- [x] 0.6 Create the Supabase project, save keys in `Backend/.env` (A)
- [ ] 0.7 Design the database: `schema.sql` with tables `students` (linked to Supabase Auth accounts), `places`, `tips`, `tip_votes`, `buddy_requests`, `buddy_reports`, `messages`, plus views for tip status. **Design note approved before running it** (A + N)
- [ ] 0.8 Backend connects to Supabase (`supabase` + `python-dotenv` libraries) and reads once: `GET /health/db` (A)

## Phase 1: Accounts (registration and login, D-1, D-17)

- [ ] 1.1 **Register** API + page: email, SRN, password → backend creates the Supabase Auth account and the `students` row. SRN format check, one account per SRN, no confirmation email (ID-1) (A + N, *proposed*)
- [ ] 1.2 **Login / logout** API + page: backend returns a session token; frontend keeps it and sends it with every request; `GET /me` says who is logged in; session renews in the background. All pages except the Emergency Card need login (A + N, *proposed*)
- [ ] 1.3 **Onboarding** "Tell us about you": name, hostel/PG, home state, languages, branch, buddy opt-in → saved to `students` (ID-3, D-3) (N, *proposed*)
- [ ] 1.4 **Fresher / senior view**: senior worked out from the SRN year; sidebar shows the **Contribute** tab only for seniors; profile chip with name + "Senior · 3rd yr" / "Fresher" (ID-2, D-2) (N, *proposed*)

**Checkpoint:** register, log in, fill onboarding, and see the right view.

## Phase 2: Quick visible features

- [ ] 2.1 **Emergency Card** page: 112, 108, campus security, warden/PG owner, health centre, nearest hospital, anti-ragging. Tap to call. Opens without login. `src/data/emergency.json`, local permanently (EM-1–4) (N; C verifies numbers)
- [ ] 2.2 **Emergency Card extras**: 3 personal contacts (saved in the browser), 4 what-to-do cards (medical, lost phone/wallet, ragging/harassment, unsafe at night), **Share my location** (one-time location → WhatsApp with a Google Maps link) (EM-5–7, D-11) (N, *proposed*)
- [ ] 2.3 **First 7 Days** page: Day 1–7 tasks from `src/data/plan.json`, each marked `all` / `hostel` / `pg` and filtered by onboarding. Checkboxes saved in `localStorage`. Each task shows where to go, what to carry and a senior tip (PL-1, PL-2, PL-4, D-13) (N + AA)
- [ ] 2.4 **Places in Supabase**: seed ~15 places across the 8 categories (including metro stations and bus stops) + `GET /places` (D-7, D-12) (A + C, *proposed*)
- [ ] 2.5 **Student Map** page: react-leaflet map centred on PES RR campus, places from `GET /places`, 8 category filters, walking time + senior tip, **Directions** button (Google Maps link) (MP-1–5) (C)
- [ ] 2.6 Link 7-Day tasks → map ("Show on map") (PL-3) (C + N)

**Checkpoint:** 3 of 6 features demo-able, behind login.

## Phase 3: Senior Tips and Ask SettleIn

- [ ] 3.1 Seed ~20 realistic tips in `seed.sql` with each senior's SRN, plus **3 demo senior accounts** for voting in the demo (ST-13, D-14, D-15) (whole team)
- [ ] 3.2 **Senior Tips** API: `GET /tips` (with Verified / May be outdated, hidden tips left out), `POST /tips` (seniors only, optional place), `PUT /tips/{id}` (own tips only; resets votes), `POST /tips/{id}/vote` (True / Not true / Outdated for seniors, Report for anyone; one vote each, never your own) (ST-1, ST-5–10, D-4, D-5) (A)
- [ ] 3.3 **Senior Tips** page (everyone): list with "Verified" and "May be outdated" badges, senior's name + year, "Student experience, not official advice" line, Report button (ST-2, ST-11) (N)
- [ ] 3.4 **Contribute** tab (seniors): Add tip (category, optional place), Help verify list (True / Not true / Outdated), My tips (edit) (ST-3, ST-6, ST-8) (N, *proposed*)
- [ ] 3.5 **Ask SettleIn** API: `POST /ask` → only verified, recent tips → Gemini → answer + sources. All 8 parts of D-10: emergency check → keyword-to-category matching → "No senior tip yet" without calling AI → top 6 tips → strict Gemini instruction → sources → "Show on map" → no-AI fallback (AI-1–7) (S + A)
- [ ] 3.6 **Ask SettleIn** chat page: suggested questions, answer with its source tips, "Show on map" button, "Open Emergency Card" button for emergency questions (AI-4–6, AI-8) (N)
- [ ] 3.7 Write `docs/API.md`, the list of all backend routes (A)

**Checkpoint:** 5 of 6 features, including the AI.

## Phase 4: Belong (Hometown Buddy, D-8, D-9)

- [ ] 4.1 **Buddy matching**: `GET /buddies` → two lists, seniors (up to 3) and freshers (up to 5), opted-in students only, scored home state 3 + each shared language 2 + branch 1 (BD-1–3) (A + N)
- [ ] 4.2 **Say hi** → request → accept. Seniors can't send the first request; a senior accepts at most 3 freshers. Seniors accept requests in the Contribute tab. No phone numbers shown (BD-4–6) (A + N)
- [ ] 4.3 **In-app chat** in the `messages` table: only the two people in a conversation can read it (checked in the backend); the page asks for new messages every 3 seconds (BD-6, BD-9) (A + N)
- [ ] 4.4 **Report & Block**: a reported student leaves the buddy pool; anti-ragging button opens the Emergency Card (BD-7, BD-8) (A + N, *proposed*)
- [ ] 4.5 (Optional) Supabase Realtime for instant chat (BD-10)

## Phase 5: Polish and pitch

- [ ] 5.1 Mobile-friendly check (AA)
- [ ] 5.2 Deploy: frontend on Vercel, backend on Render (optional; localhost demo is OK) (TE-5)
- [ ] 5.3 `docs/DEMO.md`: 3-minute demo script following "Meet Priya", with **three** seniors confirming a tip (DM-1, D-15) (N)
- [ ] 5.4 **Update the pitch deck** to match what we built: slide 14 form rules (D-6), slide 10 Realtime/RLS note (D-9), slide 11 data amounts and demo wording (D-14, D-15), slide 11 roadmap (email login is now in the MVP; `@pes.edu`-only stays Next) (N, *proposed*)
- [ ] 5.5 Rehearse twice; take screenshots as a backup in case the Wi-Fi fails

---

## If you run short on time, cut in this order
1. Deployment (demo on localhost)
2. Realtime chat (4.5)
3. Emergency Card extras (2.2)
4. "Show on map" links: task → map (2.6) and the chat's map button
5. Report & Block (4.4)
6. Buddy chat (4.3): show the buddy list and accepted requests only

**Never cut:** registration and login, onboarding, Ask SettleIn (your AI feature), Senior Tips with votes in Supabase, and the Emergency Card's official numbers.

## Progress log
| Time | Step | What got done | Who |
|------|------|---------------|-----|
| 2026-10-16 | Docs cleanup | README now covers Supabase (tech stack, architecture, what's stored where, all 3 `.env` keys, SQL setup) and notes that the backend arrives in 0.4. Replaced the Vite boilerplate `Frontend/README.md` with a SettleIn one. | N |
| 2026-10-16 | 0.0 | Walked through the frontend; added file and component comments; tab title → SettleIn; fixed "Part 9" → "step 1.1" (now 2.1). Lint and build pass. Doc: `appdocs/0.0-frontend-walkthrough.md` | N |
| 2026-10-16 | 0.1 (partly) | Frontend runs on N's laptop (Node v24.21.0): `npm install` gave 0 vulnerabilities, dev server works. Teammates check after 0.2. Doc: `appdocs/0.1-run-frontend.md` | N |
| 2026-10-16 | 0.2 (partly) | `git init`, first commit `04fa7ca`, private GitHub repo `SettleIn_0.1` created and pushed. Teammates still to be added. Doc: `appdocs/0.2-git-github.md` | N |
| 2026-10-16 | 0.4 | FastAPI backend skeleton: `.venv`, `requirements.txt` (fastapi, uvicorn), `GET /` returns a hello JSON, `/docs` works. Doc: `appdocs/0.4-backend-skeleton.md` | N (for A) |
| 2026-10-16 | 0.5 | CORS in `main.py`, `GET /health`, new `src/api.js` with `checkBackend()`, "Backend online/offline" indicator in the top bar. Doc: `appdocs/0.5-frontend-calls-backend.md` | N + A |
| 2026-10-16 | 0.6 | Supabase project `settlein` created (Mumbai, free). URL + secret key in `Backend/.env` (tested: 200 OK). Added `Backend/.env.example` and a `.gitignore` exception for it. Doc: `appdocs/0.6-supabase-project.md` | A + N |
| 2026-10-16 | 0.7 (paused) | Draft `schema.sql` used typed names as identity, which can't keep slide 14's rules. Paused before running it. Audited the whole pitch deck (slides + speaker notes) → new `REQUIREMENTS.md` and `DECISIONS.md` (16 open decisions); added a "Design checks" rule to CLAUDE.md. | N |
| 2026-10-17 | Plan revision | Decisions D-1 to D-16 made (D-10, D-11 waiting on clarification; D-17 login details proposed). Plan rebuilt: new Phase 1 "Accounts" (register/login with email + SRN + password, onboarding, fresher/senior view); places in Supabase early; deck rules for tips, buddies and Emergency Card added; new step 5.4 to update the deck; new cut order. REQUIREMENTS, TEAM_TASKS, CLAUDE.md, README updated. | N |
| 2026-10-17 | Decisions | D-10 (all 8 parts of Ask SettleIn), D-11 (Emergency Card extras incl. Share my location) and D-17 (login details) agreed. No open decisions left; steps 2.2, 3.5, 3.6 updated. | N |
