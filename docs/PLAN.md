# SettleIn Build Plan

Tick `[x]` as each step is done. Each step is small, and you test it before moving on.
After each step, write its doc in `docs/appdocs/` (see the template there).
Order: **setup → accounts → quick visible features → tips and AI → buddies → polish**, so there's always something to demo.

Before each step, check it against [REQUIREMENTS.md](REQUIREMENTS.md) (every pitch-deck promise), [DECISIONS.md](DECISIONS.md) (design choices) and, for database work, [DATABASE.md](DATABASE.md). Don't build on an open decision. Requirement IDs and decision numbers are shown in brackets.

Owners: **N** = Nanditha (team lead, backend, project design), **C** = Chag Dhaarmi (maps & data, project design), **AA** = Anushka (backend), **A** = Avani (frontend), **S** = Samaira (AI, database). *(Roles updated 2026-11-09; the team slide had Nanditha on frontend, Avani on backend and Anushka on UI design. Owners written next to older steps are kept as a record.)* Owners of existing steps are unchanged (D-16); owners marked *proposed* are for new steps and can be changed.

> **Revised 2026-10-17** after the pitch-deck audit: registration/login moved into the first phase (D-1), onboarding made core (D-3), places moved into Supabase early (D-7), and the deck's rules for tips, buddies and the Emergency Card added. Old step numbers 1.x–4.x have changed.

> **Hackathon (2026-10-17):** we keep building in this repo (A-8). Login is **fully authenticated**: SRN + password, email `<SRN>@stu.pes.edu` proven with a 6-digit code (D-19). Database design final in [DATABASE.md](DATABASE.md).

> **Final sprint (2026-10-17, evening): 3 hours to a working app, 6 hours hard stop.** This replaces the old 24-hour phases. Login now follows the Project Explanation PDF (D-26): **our own backend** does sign-up, the 6-digit email code, bcrypt password hashing and JWT login tokens; data lives in **SQLite locally** and switches to **Supabase PostgreSQL** with one setting (`DATABASE_URL`). Every screen follows the prototype: **read [PROTOTYPE.md](PROTOTYPE.md) before each step.**

## Sprint plan (3 hours)
Build in this order. Each step ends with something you can click. Times are targets; if a step runs 15 min over, use the cut list.

| Step | What | Target | Done by |
|------|------|--------|---------|
| S0 | Landing page like the prototype + docs | 15 min | 0:15 |
| S1 | Backend core: database + demo data | 25 min | 0:40 |
| S2 | Authenticated login: register, code, login, onboarding | 40 min | 1:20 |
| S3 | Home (fresher/senior), Emergency Card, First 7 Days | 20 min | 1:40 |
| S4 | Student Map | 15 min | 1:55 |
| S5 | Senior Tips + verify + Ask SettleIn (RAG) | 35 min | 2:30 |
| S6 | Hometown Buddy + chat | 20 min | 2:50 |
| S7 | Polish, demo script, docs | 10 min | 3:00 |

### S0 Landing page (N)
- [x] S0.1 `docs/PROTOTYPE.md`: prototype link, screen → step table, visual style; screenshot in `docs/prototype/`
- [x] S0.2 Landing page (`src/pages/Landing.jsx`): navy hero, "Find your way. Find your people. Feel at home.", fresher/senior buttons, Ask SettleIn phone mock, Bengaluru skyline, problem (Meet Priya), 3 pillars, how it works, 4 signature features + safety chips, red Emergency Card banner, team. Opens first; buttons lead into the app
- [x] S0.3 App re-themed to the prototype colours (navy, amber, cream; Fraunces headings)

### S1 Backend core (A)
- [x] S1.1 `requirements.txt`: add `sqlalchemy`, `pyjwt`, `bcrypt`, `python-dotenv`, `httpx` (all ship Windows wheels)
- [x] S1.2 `Backend/app/db.py`: SQLAlchemy tables `users`, `email_otps`, `places`, `tips`, `tip_votes`, `plan_progress`, `buddy_requests`, `messages`. SQLite file `Backend/data/settlein.db` by default; `DATABASE_URL` → Supabase
- [x] S1.3 `Backend/app/seed.py`: demo fresher **Priya** `PES1UG26CS999@stu.pes.edu` / `demo1234`, demo senior **Anjali** `PES1UG24CS101` / `senior1234`, 3 more seniors (so 3 votes can verify a tip), ~12 places, ~15 tips (most verified). Runs on first start
- [x] S1.4 All routes under `/api/...`; `GET /api/health` checks the database

### S2 Authenticated login (A + N) [D-1, D-19, D-26]
- [x] S2.1 `Backend/app/pes.py`: SRN check `^PES[12](UG|PG)\d{2}[A-Z]{2}\d{3}$` → campus, intake year, branch (CS, AM, EC, EE, ME, BT), role (`26` = fresher, `23`–`25` = senior, future = rejected)
- [x] S2.2 `POST /api/auth/register`: name, SRN, password (8+ chars, a letter and a number), hostel/PG, home state, language → user saved **unverified**, bcrypt hash, 6-digit code emailed to `<SRN>@stu.pes.edu` (SMTP if set; otherwise **demo mode prints the code in the backend console**)
- [x] S2.3 `POST /api/auth/verify`: code right (10-min expiry, 5 tries) → account active → JWT returned. `POST /api/auth/resend` (after 60 s)
- [x] S2.4 `POST /api/auth/login` (SRN or PES email + password; unverified → "Enter the code we sent"), `GET /api/me`, `PUT /api/me` (role/year/branch can't be changed)
- [x] S2.5 Frontend: Login, Register (role/year/branch badges appear as the SRN is typed, email filled in), Verify (6 boxes), onboarding fields inside Register. Token kept in `localStorage`, sent as `Authorization: Bearer …`; logout. Every page except Landing and Emergency Card needs login

### S3 Settle basics (N)
- [x] S3.1 Home: fresher dashboard (next plan task, Ask box, buddy status) and senior dashboard (tips to verify, buddy requests), profile chip "Fresher" / "Senior · 3rd yr"
- [x] S3.2 Emergency Card (no login): 112, 108, 1800-180-5522 anti-ragging, 1091 women's helpline, campus security + health centre (`TODO: verify`), save warden/PG number on the device, **Share my location** (Google Maps link)
- [x] S3.3 First 7 Days: Day 1–7 tasks (hostel/PG variants), where to go, what to carry, senior tip, **Show on map**; ticks saved per account (`plan_progress`)

### S4 Student Map (C)
- [x] S4.1 `npm install leaflet react-leaflet`; `GET /api/places`; map centred on PES RR campus; filters Food, Print, Health, Metro, Bus; pin popup with tip, walking time, **Directions** (Google Maps link)

### S5 Senior Tips + Ask SettleIn (A + S + N)
- [x] S5.1 `GET /api/tips` (verified + unverified badges), `POST /api/tips` (seniors only, 403 for freshers; blocks phone numbers, links, UPI IDs), `POST /api/tips/{id}/vote` (True / Not true / Outdated, never your own, one each), `POST /api/tips/{id}/report`. Verified = 3 senior "True" votes; 3 reports hide it
- [x] S5.2 Senior Tips page (everyone) + senior **Contribute**: Add tip (category + pick a place), Help verify list, My tips
- [x] S5.3 `POST /api/ask`: emergency words → "Open Emergency Card"; keyword retrieval over **verified** tips (synonyms: xerox→print, chemist→pharmacy, BMTC→bus); nothing matches → "No verified tip yet" (no AI call); else top 3 tips → Gemini Flash with the strict prompt → answer with [1] citations; Gemini fails → quote the best tip
- [x] S5.4 Ask SettleIn chat page: suggested questions, answer + source cards ("Tip by Anjali · Verified by 3 seniors"), Show on map

### S6 Hometown Buddy (A + N)
- [x] S6.1 `GET /api/buddies` (opted-in, scored home state 3 + language 2 + branch 1), `POST /api/buddies/request` (freshers only send; a senior accepts at most 3), `POST /api/buddies/{id}/accept|decline|block`
- [x] S6.2 `GET/POST /api/chats/{request_id}/messages` (only the two people; same safety filter); chat page asks for new messages every 3 s

### S6b Mystery feature: PES faculty class tips (D-30)
- [x] S6b.1 Faculty sign-up with official `name@pes.edu` email (no spaces; `@stu.pes.edu` rejected) + 6-digit code + new SettleIn password; role `faculty`
- [x] S6b.2 `class_tips` table + `/api/class-tips` (faculty post/delete, everyone reads by subject); Class Tips page; faculty Home; Ask SettleIn cites class tips as "PES faculty"

### S7 Polish (N + AA)
- [x] S7.1 Mobile check at 360 px; `docs/DEMO.md` (follow the 3 stories in PROTOTYPE.md); appdocs for each step; progress log

**Checkpoint at 1:40:** landing, login with a real code, Home, Emergency Card and 7-day plan work. **Checkpoint at 2:30:** Ask SettleIn answers from a verified tip.

## If you run short on time, cut in this order
1. Deployment (demo on localhost)
2. Official PES FAQs (prototype screen 09) and Gemini embeddings (keyword retrieval only)
3. Location picker: keep "pick an existing place"; no drop-a-pin
4. Report & Block buttons
5. Buddy chat (keep list + request + accept)
6. Show on map links
7. Real email sending: demo mode prints the code in the console (the code check itself is **never** switched off)

**Never cut:** authenticated login with the code check, Emergency Card official numbers, Ask SettleIn answering only from verified tips, 3-senior verification.

<details>
<summary>Old 24-hour plan (superseded by the sprint above; kept for history)</summary>


### Time budget (24 hours)
| Phase | Budget | Aim to finish by |
|-------|--------|------------------|
| 0 Remaining setup (0.7–0.9) | ~2 h | hour 2 |
| 1 Accounts | ~4 h | hour 6 |
| 2 Quick visible features | ~4 h | hour 10 |
| 3 Senior Tips + Ask SettleIn | ~5 h | hour 15 |
| 4 Hometown Buddy | ~4 h | hour 19 |
| 5 Polish and pitch | ~2 h | hour 21 |
| Buffer | ~3 h | surprises and sleep |

**If you're behind at hour 12**, start using the cut list at the bottom.

---

### Phase 0: Setup

- [x] 0.0 Walkthrough of the existing frontend code (understand what ChatGPT generated) (N)
- [ ] 0.1 Everyone can run the frontend: `cd Frontend` → `npm install` → `npm run dev` (N). *Works on N's laptop; teammates confirm after 0.2*
- [ ] 0.2 `git init`, first commit, push to a GitHub repo, add teammates (N). *Pushed to https://github.com/nandithabharath31-cell/SettleIn_0.1 (private); teammates still to be added*
- [ ] 0.3 Get a free Gemini API key from Google AI Studio (S). *Waiting on Samaira; needed by step 3.5*
- [x] 0.4 Backend skeleton: FastAPI "hello" route running at `localhost:8000/docs` (A)
- [x] 0.5 Frontend calls the backend once (prove they talk to each other) (N + A)
- [x] 0.6 Create the Supabase project, save keys in `Backend/.env` (A)
- [ ] 0.7 **Database**: write `Backend/db/schema.sql` exactly as in [DATABASE.md](DATABASE.md): 8 tables (`students` with `user_id`, `places` with `added_by`, `tips`, `tip_votes`, `official_faqs`, `buddy_requests`, `messages`, `buddy_reports`), 3 views (`student_profiles`, `tip_status`, `map_places`), RLS and grants. Run it in the Supabase SQL Editor and check every table and view exists (A + N)
- [ ] 0.8 Backend connects to Supabase (`supabase` + `python-dotenv` libraries) and reads once: `GET /health/db` (A)
- [ ] 0.9 **Email codes set up** (D-19): team Gmail + Google app password as Supabase custom SMTP; "Confirm signup" email shows the 6-digit code; code expires after 10 min; password rule (8+ characters, letters and digits) in Supabase Auth settings. Test that a code reaches a real `@stu.pes.edu` inbox (A + N, *proposed*)

### Phase 1: Accounts (registration and login, D-1, D-17)

- [ ] 1.1 **Register** API + page: student types **SRN + password**; email `<SRN>@stu.pes.edu` is filled in automatically → backend checks the SRN format and password rule, asks Supabase Auth to create the account and email a 6-digit code (ID-1, ID-5, ID-9, D-19) (A + N, *proposed*)
- [ ] 1.1b **Verify code** page + API: 6 boxes for the code, "Resend code" after 60 s; when the code is right, the backend creates the `students` row and logs the student in. Demo accounts are created pre-confirmed in the Supabase dashboard (ID-8, D-19) (A + N, *proposed*)
- [ ] 1.2 **Login / logout** API + page: SRN or PES email + password (not verified yet → "Enter the code we sent"); backend returns a session token; frontend keeps it and sends it with every request; `GET /me` says who is logged in; session renews in the background. All pages except the Emergency Card need login (A + N, *proposed*)
- [ ] 1.3 **Onboarding** "Tell us about you": name, hostel/PG, home state, languages, branch, buddy opt-in → saved to `students` (ID-3, D-3) (N, *proposed*)
- [ ] 1.4 **Fresher / senior view**: senior worked out from the SRN year; sidebar shows the **Contribute** tab only for seniors; profile chip with name + "Senior · 3rd yr" / "Fresher" (ID-2, D-2) (N, *proposed*)

**Checkpoint:** register, log in, fill onboarding, and see the right view.

### Phase 2: Quick visible features

- [ ] 2.1 **Emergency Card** page: 112, 108, campus security, warden/PG owner, health centre, nearest hospital, anti-ragging. Tap to call. Opens without login. `src/data/emergency.json`, local permanently (EM-1–4) (N; C verifies numbers)
- [ ] 2.2 **Emergency Card extras**: 3 personal contacts (saved in the browser), 4 what-to-do cards (medical, lost phone/wallet, ragging/harassment, unsafe at night), **Share my location** (one-time location → WhatsApp with a Google Maps link) (EM-5–7, D-11) (N, *proposed*)
- [ ] 2.3 **First 7 Days** page: Day 1–7 tasks from `src/data/plan.json`, each marked `all` / `hostel` / `pg` and filtered by onboarding. Checkboxes saved in `localStorage`. Each task shows where to go, what to carry and a senior tip (PL-1, PL-2, PL-4, D-13) (N + AA)
- [ ] 2.4 **Places in Supabase**: seed ~15 places across the 8 categories (including metro stations and bus stops) + `GET /places`. `places` has `added_by` (empty for team places); the map reads the `map_places` view, so senior pins show only once their tip is Verified (D-7, D-12, D-21, MP-7) (A + C, *proposed*)
- [ ] 2.5 **Student Map** page: react-leaflet map centred on PES RR campus, places from `GET /places`, 8 category filters, walking time + senior tip, **Directions** button (Google Maps link) (MP-1–5) (C)
- [ ] 2.6 Link 7-Day tasks → map ("Show on map") (PL-3) (C + N)

**Checkpoint:** 3 of 6 features demo-able, behind login.

### Phase 3: Senior Tips and Ask SettleIn

- [ ] 3.1 Seed ~20 realistic tips in `seed.sql` with their seniors as students **without a login** (they can claim their row later, D-22), plus **3 demo senior accounts** created pre-confirmed for voting in the demo (ST-13, D-14, D-15, D-19) (whole team)
- [ ] 3.1b **Official PES FAQs**: collect ~20–30 FAQs from official PES pages into the "FAQs" sheet tab (question, answer, topic, keywords, source link, date checked) → `official_faqs` in `seed.sql` (AI-9, D-20) (S + C, *proposed*)
- [ ] 3.2 **Senior Tips** API: `GET /tips` (with Verified / May be outdated, hidden tips left out), `POST /tips` (seniors only, optional place), `PUT /tips/{id}` (own tips only, not when hidden; deletes True / Not true / Outdated votes, keeps reports, D-5), `POST /tips/{id}/vote` (True / Not true / Outdated for seniors, Report for anyone; one vote each, never your own) (ST-1, ST-5–10, D-4, D-5) (A)
- [ ] 3.3 **Senior Tips** page (everyone): list with "Verified" and "May be outdated" badges, senior's name + year, "Student experience, not official advice" line, Report button (ST-2, ST-11) (N)
- [ ] 3.4 **Contribute** tab (seniors): Add tip (category + **exact location**: pick a place, drop and drag a pin, or use my current location, within 2 km of campus), Help verify list (True / Not true / Outdated, with a small map of the pin), My tips (edit) (ST-3, ST-6, ST-8, MP-6, MP-7, D-21) (N, *proposed*)
- [ ] 3.5 **Ask SettleIn** API: `POST /ask` → only verified, recent tips **and official PES FAQs** (D-20) → Gemini → answer + sources. All 8 parts of D-10: emergency check → keyword-to-category matching → "No senior tip yet" without calling AI → top 6 tips → strict Gemini instruction → sources → "Show on map" → no-AI fallback (AI-1–7) (S + A)
- [ ] 3.6 **Ask SettleIn** chat page: suggested questions, answer with its sources labelled **📘 Official PES FAQ** or **💬 Senior tip**, "Show on map" button, "Open Emergency Card" button for emergency questions (AI-4–6, AI-8) (N)
- [ ] 3.7 Write `docs/API.md`, the list of all backend routes (A)

**Checkpoint:** 5 of 6 features, including the AI.

### Phase 4: Belong (Hometown Buddy, D-8, D-9)

- [ ] 4.1 **Buddy matching**: `GET /buddies` → two lists, seniors (up to 3) and freshers (up to 5), opted-in students only, scored home state 3 + each shared language 2 + branch 1 (BD-1–3) (A + N)
- [ ] 4.2 **Say hi** → request → accept. Seniors can't send the first request; a senior accepts at most 3 freshers. Seniors accept requests in the Contribute tab. No phone numbers shown (BD-4–6) (A + N)
- [ ] 4.3 **In-app chat** in the `messages` table: only the two people in a conversation can read it (checked in the backend); the page asks for new messages every 3 seconds (BD-6, BD-9) (A + N)
- [ ] 4.4 **Report & Block**: a reported student leaves the buddy pool; anti-ragging button opens the Emergency Card (BD-7, BD-8) (A + N, *proposed*)
- [ ] 4.5 (Optional) Supabase Realtime for instant chat (BD-10)

### Phase 5: Polish and pitch

- [ ] 5.1 Mobile-friendly check (AA)
- [ ] 5.2 Deploy: frontend on Vercel, backend on Render (optional; localhost demo is OK) (TE-5)
- [ ] 5.3 `docs/DEMO.md`: 3-minute demo script following "Meet Priya", with **three** seniors confirming a tip (DM-1, D-15) (N)
- [ ] 5.4 **Update the pitch deck** to match what we built: slide 14 form rules (D-6), slide 10 Realtime/RLS note (D-9), slide 11 data amounts and demo wording (D-14, D-15), slide 11 roadmap (**PES-email login** and **seniors add map pins** are now in the MVP, D-19, D-21), slides 5, 6, 7n, 9 "answers only from verified senior tips" → "…and official PES FAQs" (D-20) (N, *proposed*)
- [ ] 5.5 Rehearse twice; take screenshots as a backup in case the Wi-Fi fails

---

### If you run short on time, cut in this order
1. Deployment (demo on localhost)
2. Realtime chat (4.5)
3. Emergency Card extras (2.2)
4. "Show on map" links: task → map (2.6) and the chat's map button
5. Report & Block (4.4)
6. Buddy chat (4.3): show the buddy list and accepted requests only
7. Location picker (D-21): keep "pick an existing place", drop the pin and current-location options
8. If email codes fail at the event: demo with the pre-verified demo accounts (never switch off the code check in the app)

**Never cut:** registration and login, onboarding, Ask SettleIn (your AI feature), Senior Tips with votes in Supabase, and the Emergency Card's official numbers.

</details>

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
| 2026-10-17 | Ideathon brief | New `docs/IDEATHON.md` for the ideathon round: problem, solution, UI/UX framework (principles, design tokens, sitemap, wireframes), framework per layer, architecture and RAG diagrams, proposed database design for 0.7 (7 tables + `tip_status` view, ER diagram), API list, trust and safety, presentation plan and demo script. D-18 (how to build the prototype) opened. | N |
| 2026-10-17 | Ideathon prototype | D-18 decided: interactive Figma prototype (https://www.figma.com/design/3FnZ5zfbmkz2fwGnXCU1Nc) with a cover board and 18 linked phone screens in 3 rows (fresher sign-up and settle; fresher solve and belong; senior Contribute tab), 3 Present-mode flows. Database design in IDEATHON.md agreed for 0.7. Doc: `appdocs/ideathon-figma-prototype.md` | N |
| 2026-10-17 | Decisions | D-19 (PES email `<SRN>@stu.pes.edu` + 6-digit code + password rule), D-20 (official PES FAQs as a labelled source for Ask SettleIn), D-21 (exact tip location: pick place / drop pin / current location, 2 km limit, pin live after Verified) agreed. New steps 0.9, 1.1b, 3.1b; steps 0.7, 1.1, 1.2, 2.4, 3.4, 3.5, 3.6, 5.4 and the cut order updated. REQUIREMENTS, IDEATHON, CLAUDE.md, README, TEAM_TASKS updated. | N |
| 2026-10-17 | Ideathon prototype v2 | Figma prototype rebuilt with 21 linked screens: Register (SRN → PES email) + Verify code (D-19), Ask answer citing an official PES FAQ (D-20), Add tip location picker + Help verify with pin (D-21). Doc `appdocs/ideathon-figma-prototype.md` updated. | N |
| 2026-10-17 | Merge | Back in this conversation: decided to keep building in `SettleIn_0.1` (A-8; the separate `SettleIn` repo was dropped). New `DATABASE.md` = final design merging IDEATHON section 9 with the database review (D-5 revised; D-22 separate `user_id` + seeded seniors claim their row after the code check; D-23 11 tip categories; D-24 matching in Python; D-25 checklist in browser) and D-19–D-21. IDEATHON section 9, DECISIONS, PLAN (time budget, 0.7, 3.1, 3.2), REQUIREMENTS, CLAUDE.md, AGENTS.md, TEAM_TASKS, READMEs updated. | N |
| 2026-10-17 | Sprint plan | 3-hour sprint (S0–S7) replaces the 24-hour phases. Login and database follow the Project Explanation PDF (D-26: own auth with bcrypt + JWT + 6-digit code, SQLite locally / Supabase via `DATABASE_URL`). New `docs/PROTOTYPE.md` (Figma link, screen → step table, visual style) and `docs/prototype/landing-page.png`. | N |
| 2026-10-17 | S0 | Landing page built to match the prototype (`src/pages/Landing.jsx`, `Landing.css`); app re-themed navy/amber/cream with Fraunces headings. Doc: `appdocs/S0-landing-page.md` | N |
| 2026-10-17 | S1 + S2 | Backend rebuilt in `Backend/app/`: SQLAlchemy tables (SQLite locally, Supabase via `DATABASE_URL`), demo seed (Priya / Anjali + 4 more, 12 sample places, 15 tips, 13 verified), SRN rules, bcrypt passwords, 6-digit codes (SMTP or console demo mode), JWT login, `/api/auth/*`, `/api/me`, `/api/health`. Frontend: Login, Register (SRN badges, password checklist, onboarding), Verify (6 boxes, resend after 60 s), profile chip + log out, login required except Landing/Emergency Card. 18 API checks + browser click-through pass. Doc: `appdocs/S1-S2-login.md` | N + A |
| 2026-10-17 | Docs + fix | Fixed `WinError 10013` (port 8000 used by another SettleIn copy): backend on 8001 + `Frontend/.env.local` with `VITE_API_URL`. New `python -m app.test_email` to test real email. All docs brought in line with D-26 and the sprint: README (run steps, demo logins, ports, email), CLAUDE/AGENTS, Frontend README, REQUIREMENTS (ID-1/3/5/7/8/9 done in S2, step-number map), DATABASE/IDEATHON/DECISIONS (superseded notes), TEAM_TASKS (sprint jobs), PROTOTYPE (status), S1-S2 doc (turn on real emails). | N |
| 2026-10-17 | Email via PES Outlook | Codes can be sent from a `@stu.pes.edu` account: backend picks smtp.office365.com:587 + STARTTLS for Microsoft accounts (Gmail stays 465). Checked: stu.pes.edu mail is Microsoft 365 and its server offers LOGIN + XOAUTH2. Sending failures now show a friendly 502 to the student and the real reason in the backend log; `test_email` explains Microsoft errors (5.7.139 = PES has SMTP AUTH off). Docs: S1-S2 "Option A", `.env.example`, README, D-26. | N |
| 2026-10-17 | No PES passwords | Team lead's rule: never use a real PES password. Register/Login now say "Create a SettleIn password. Never use your PES password here"; Verify says "Check your PES Outlook". Backend refuses an `@pes.edu` sender; codes are sent from a separate team mailbox (Outlook.com via smtp.office365.com:587, or Gmail) to the student's PES Outlook inbox. Docs: S1-S2 (flow diagram + Options A/B), `.env.example`, README, D-26, CLAUDE/AGENTS. | N |
| 2026-10-18 | S3–S7 + mystery | Complete working app following the prototype: database from `docs/database` (D-29) with the team's CSV data, Supabase SQL + auto-create via `DATABASE_URL`, Home (fresher/senior/faculty), Emergency Card, First 7 Days, Student Map (Leaflet), Ask SettleIn (RAG, optional Gemini), Senior Tips + Contribute (verify/add/my tips), Hometown Buddy + chat, and the mystery feature: PES faculty class tips (D-30). 57 API + 30 browser checks pass. Docs: `appdocs/S3-S6-full-app.md`, `DEMO.md`. | N |
| 2026-10-18 | Supabase + Gemini | Supabase connected: `db.py` now encodes special characters in the DB password, drops `?pgbouncer=true`, works with the 6543 pooler, and turns RLS on for all 13 tables; tables created and seeded in the team's project. Gemini: new `app/gemini.py` (finds usable flash models, key in header, logs why it fails) + `python -m app.test_gemini`. 57 API checks pass. | N |
| 2026-10-18 | S7 code login | "Email me a code" login for @stu.pes.edu / @pes.edu (D-31): `/api/auth/login-code`, verify now always checks the code (security hole fixed), new `app/mailer.py` with Outlook OAuth2 (XOAUTH2) + `python -m app.outlook_setup`, pre-filled sign-up for new emails. 24 + 18 + 57 API checks and 11 browser checks pass. Not committed (team lead's instruction). Doc: `appdocs/S7-otp-login.md` | N |
| 2026-10-18 | S8 deploy prep | Vercel-ready: `Backend/api/index.py` + `vercel.json`, no data/ folder on Vercel (clear error without DATABASE_URL), `ALLOWED_ORIGINS` CORS setting, `Frontend/.env.example`. Simulated Vercel run + 99 API checks pass. Guide: `appdocs/S8-deploy-vercel.md` | N |
| 2026-10-18 | S8 fix | Deployed backend answered 404 everywhere: the `vercel.json` rewrite sent all paths to `/api/index`. Removed `vercel.json` and `api/index.py`; Vercel's FastAPI preset runs `main.py` directly. Guide updated. | N |
| 2026-10-18 | S8 fix 2 | Backend deploy made independent of the dashboard preset: `Backend/vercel.json` with `builds` (@vercel/python, main.py) + `routes` (all paths). | N |
| 2026-11-09 | Tip ratings | 👍/👎 on verified Senior Tips (D-32): `tip_reactions` table (created in Supabase, RLS on), `POST /api/tips/{id}/react`, score + Top rated / Newest sort, redesigned tip cards; sample ratings in the fresh-database seed. Also fixed the frontend pointing at port 8001 (now 8000, `.env.local`). 44 + 8 checks pass. Not committed. | N |
| 2026-11-09 | Speed | Measured on Supabase (Tokyo, ~130 ms per DB trip): Ask SettleIn 68 s -> ~2 s (fast flash-lite Gemini models first, 10 s limit, max 2 tries, slow models skipped 10 min); Senior Tips 8.9 s / 76 queries -> ~1 s / 7 (batched authors, places, votes, ratings); Map 2.0 -> 0.6 s; Plan 1.4 -> 0.7 s; Home 2.0 -> 1.0 s (3 counts in one query); no per-request pool_pre_ping (pool_recycle=240). All checks pass. Not committed. | N |
| 2026-11-09 | Seamless pages | Browser memory for page data (useLoad keys, stale-while-revalidate), preload of the main pages right after login, placeholders instead of "Loading…", category/subject filters done in the browser, old list kept visible during sort changes, ratings patched into memory. Measured with real Supabase: page switches 44-116 ms (were ~0.5-1 s), category switch 61 ms (was 2.3 s). Cache cleared on login/logout. Not committed. | N |
| 2026-11-09 | Buddy limit removed | D-33: seniors can guide any number of freshers (backend checks, "Has 3 freshers" badge, "/3" counters and "max 3" chips removed; cards show "Guiding N freshers"). Tested: one senior accepted 7 freshers; all checks pass. Not committed. | N |
| 2026-11-09 | Batchmates + rooms | D-34: Hometown Buddy tabs (Seniors / Freshers like you / <State> room), fresher-to-fresher requests and chats, filters (state, language, branch, hostel/PG), hometown group rooms with reports and rate limits, anti-spam (20 pending hi's a day). Supabase upgraded automatically (`buddy_requests.kind` + 3 room tables, RLS on; existing 10 requests = mentor). 36 new + 44 regression checks and 14 browser checks pass. Not committed. | N |
| 2026-11-09 | Buddy look | Calmer Hometown Buddy (same theme): amber only as accent (Send, hover, thin stripe); cream match chips with icons, pastel avatars, outlined Say hi, navy Accept/Chat, ghost Decline; two-column layout with a sticky Your chats panel; filter bar with result count; one-line safety note; pale-amber own bubbles in buddy chats and rooms; card buttons in a footer row. Phone layout checked (no sideways scroll). Not committed. | N |
| 2026-11-09 | Team roles | Roles updated on the landing page and in README, PLAN, IDEATHON, TEAM_TASKS: Nanditha team lead + backend, Anushka backend, Avani frontend, Samaira AI, Chag maps & data. (Pitch deck and Project Explanation PDF still show the old roles.) | N |
| 2026-11-09 | Day scholars + faculty | D-35: Hostel / PG / **Day scholar** at sign-up (+ optional travel area), 4 sample day-scholar plan tasks, Day scholar buddy filter and travel matches, **My details** page (students + faculty), **For PES faculty** section and menu link on the landing page, Senior Tips students-only on the server (list, ratings, reports, map pins, Ask, academic-only questions for faculty). Supabase upgraded automatically (`users.commute_area`, 4 tasks). 22 new + 44 + 36 checks and 14 browser checks pass. Not committed. | N |
| 2026-11-09 | Faculty in hero | Landing hero now has a third role button "👩‍🏫 I'm PES faculty" (outlined, next to fresher/senior; opens faculty sign-up); the small text link was removed; buttons fit one row on desktop and stack on phones. Not committed. | N |
| 2026-11-09 | Team roles | Project design added to Nanditha and Chag Dhaarmi; Chag Dhaarmi listed second (landing page, README, PLAN, IDEATHON, TEAM_TASKS). Not committed. | N |
| 2026-11-09 | Team roles | Database added to Samaira's role (AI, Database) on the landing page, README, PLAN, IDEATHON, TEAM_TASKS. Not committed. | N |
| 2026-11-09 | README | README rewritten for readers: hero screenshot + badges, the problem (Meet Priya), the idea (pillars), screenshot gallery (10 app screenshots in docs/screenshots/, demo data), why you can trust it, who it's for, architecture diagram + stack, 2-minute run guide with demo logins, optional settings and deploy in collapsible sections, links, team. Clone URL fixed to the SettleIn repo. Not committed. | N |
| 2026-11-09 | Going public | Removed unused Vite starter images, public/icons.svg and the outdated docs/PLAN.docx; replaced the team's real SRNs used as examples with made-up ones (PES1UG26CS000-AM004); no secrets found in history. Commit history kept in full (a one-commit reset was undone the same day at the team lead's request). The Project Explanation PDF and pitch deck are kept (they list the team's SRNs). | N |
| 2026-11-09 | Public-ready | MIT LICENSE added (README badge + footer); backend refuses to start on Vercel without JWT_SECRET (the fallback secret is public once the repo is public). Live checks: backend healthy, forged tokens refused, unknown sites blocked by CORS; frontend still needs ALLOWED_ORIGINS. | N |
| 2026-11-09 | SRNs hidden | Team's real SRNs replaced with made-up ones (PES1UG26CS000-AM004) inside the Project Explanation PDF (team table) and the pitch deck; originals kept outside the repo in SettleIn_1.0/originals-with-real-SRNs/. Older commits still contain the originals (team lead chose not to rewrite history). | N |
| 2026-11-09 | License | MIT license removed; LICENSE is now an "All rights reserved" notice (no copying or reuse without Team MOSAIC's written permission). README badge and footer updated. Not committed. | N |
