# SettleIn Build Plan

Tick `[x]` as each step is done. Each step is small, and you test it before moving on.
After each step, write its doc in `docs/appdocs/` (see the template there).
Order = **easiest and most visible first**, so you have something to demo at every point.

Before each step, check it against [REQUIREMENTS.md](REQUIREMENTS.md) (every pitch-deck promise) and [DECISIONS.md](DECISIONS.md) (design choices). Don't build on an open decision.

> ⏸️ **On hold (2026-10-16):** the pitch-deck audit found promises missing from this plan (SRN sign-in, Contribute tab, tip voting rules, buddy rules, Emergency Card extras…). The steps below will be revised once the open decisions D-1 to D-16 in DECISIONS.md are made. Step 0.7 waits for that.

Owners from the team slide: **N** = Nanditha (lead/frontend), **A** = Avani (backend), **S** = Samaira (AI), **C** = Chag (maps & data), **AA** = Anushka (UI).

---

## Phase 0: Setup

- [x] 0.0 Walkthrough of the existing frontend code (understand what ChatGPT generated) (N)
- [ ] 0.1 Everyone can run the frontend: `cd Frontend` → `npm install` → `npm run dev` (N). *Works on N's laptop; teammates confirm after 0.2*
- [ ] 0.2 `git init`, first commit, push to a GitHub repo, add teammates (N). *Pushed to https://github.com/nandithabharath31-cell/SettleIn_0.1 (private); teammates still to be added*
- [ ] 0.3 Get a free Gemini API key from Google AI Studio (S). *Waiting on Samaira; needed by step 2.4*
- [x] 0.4 Backend skeleton: FastAPI "hello" route running at `localhost:8000/docs` (A)
- [x] 0.5 Frontend calls the backend once (prove they talk to each other) (N + A)
- [x] 0.6 Create the Supabase project, save keys in `Backend/.env` (A)
- [ ] 0.7 *(draft `schema.sql` written, NOT run; waiting on decisions D-1 to D-16)* Design the database: `schema.sql` with tables `tips`, `tip_confirmations`, `buddies`, `buddy_requests`, `messages` (A + N)
- [ ] 0.8 Backend reads from Supabase once (`GET /health/db`) (A)

## Phase 1: Frontend features (local data, quick wins)

- [ ] 1.1 **Emergency Card** page: 112, 108, campus security, warden, health centre, anti-ragging. Tap to call. `src/data/emergency.json`, which stays local permanently (N; C verifies numbers)
- [ ] 1.2 **First 7 Days** page: Day 1–7 tasks from `src/data/plan.json`. Checkboxes saved in `localStorage`. Each task shows where to go, what to carry, and a senior tip (N + AA)
- [ ] 1.3 **Student Map** page: react-leaflet map centred on PES RR campus, ~15 places from `src/data/places.json`, filters (Food / Print / Health / Metro) (C)
- [ ] 1.4 Link 7-Day tasks → map ("Show on map") (C + N)

**Checkpoint:** 3 of 6 features demo-able.

## Phase 2: Supabase-backed features

- [ ] 2.1 Seed ~20 realistic tips in `seed.sql` (SIM, mess, printing, metro, hostel water...) (whole team)
- [ ] 2.2 **Senior Tips** API: `GET /tips`, `POST /tips`, `POST /tips/{id}/confirm`. 3 confirmations = verified (A)
- [ ] 2.3 **Senior Tips** page: list with "Verified" badge, add-tip form, Confirm button (N)
- [ ] 2.4 **Ask SettleIn** API: `POST /ask` → fetch verified tips from Supabase → send them + the question to Gemini → answer. No matching tip means "No senior tip yet" (S + A)
- [ ] 2.5 **Ask SettleIn** chat page with suggested questions (N)
- [ ] 2.6 Move plan + places from JSON into Supabase tables (`plan_tasks`, `places`), served by `GET /plan` and `GET /places` (A + C)
- [ ] 2.7 Write `docs/API.md`, the list of all backend routes (A)

**Checkpoint:** 5 of 6 features, including the AI.

## Phase 3: Belong

- [ ] 3.1 **Hometown Buddy**: pick home state → list seniors + freshers from the `buddies` table (A + N)
- [ ] 3.2 "Say hi" → request → (demo) accept → in-app chat in the `messages` table, page refreshes every few seconds. No phone numbers shown (A + N)
- [ ] 3.3 (Optional) Supabase Realtime for instant chat

## Phase 4: Polish and pitch

- [ ] 4.1 Onboarding: hostel/PG, home state, branch (optional)
- [ ] 4.2 Mobile-friendly check (AA)
- [ ] 4.3 Deploy: frontend on Vercel, backend on Render (optional; localhost demo is OK)
- [ ] 4.4 `docs/DEMO.md`: 3-minute demo script following "Meet Priya" (N)
- [ ] 4.5 Rehearse twice; take screenshots as a backup in case the Wi-Fi fails

---

## If you run short on time, cut in this order
1. Deployment (demo on localhost)
2. Onboarding
3. Realtime chat / buddy chat (show the buddy list only)
4. Step 2.6 (plan + places stay as JSON; tips, AI and buddies are still in Supabase)

**Never cut:** Ask SettleIn (your AI feature), Senior Tips in Supabase, and the Emergency Card.

## Progress log
| Time | Step | What got done | Who |
|------|------|---------------|-----|
| 2026-10-16 | Docs cleanup | README now covers Supabase (tech stack, architecture, what's stored where, all 3 `.env` keys, SQL setup) and notes that the backend arrives in 0.4. Replaced the Vite boilerplate `Frontend/README.md` with a SettleIn one. | N |
| 2026-10-16 | 0.0 | Walked through the frontend; added file and component comments; tab title → SettleIn; fixed "Part 9" → "step 1.1". Lint and build pass. Doc: `appdocs/0.0-frontend-walkthrough.md` | N |
| 2026-10-16 | 0.1 (partly) | Frontend runs on N's laptop (Node v24.21.0): `npm install` gave 0 vulnerabilities, dev server works. Teammates check after 0.2. Doc: `appdocs/0.1-run-frontend.md` | N |
| 2026-10-16 | 0.2 (partly) | `git init`, first commit `04fa7ca`, private GitHub repo `SettleIn_0.1` created and pushed. Teammates still to be added. Doc: `appdocs/0.2-git-github.md` | N |
| 2026-10-16 | 0.4 | FastAPI backend skeleton: `.venv`, `requirements.txt` (fastapi, uvicorn), `GET /` returns a hello JSON, `/docs` works. Doc: `appdocs/0.4-backend-skeleton.md` | N (for A) |
| 2026-10-16 | 0.5 | CORS in `main.py`, `GET /health`, new `src/api.js` with `checkBackend()`, "Backend online/offline" indicator in the top bar. Doc: `appdocs/0.5-frontend-calls-backend.md` | N + A |
| 2026-10-16 | 0.6 | Supabase project `settlein` created (Mumbai, free). URL + secret key in `Backend/.env` (tested: 200 OK). Added `Backend/.env.example` and a `.gitignore` exception for it. Doc: `appdocs/0.6-supabase-project.md` | A + N |
| 2026-10-16 | 0.7 (paused) | Draft `schema.sql` used typed names as identity, which can't keep slide 14's rules. Paused before running it. Audited the whole pitch deck (slides + speaker notes) → new `REQUIREMENTS.md` and `DECISIONS.md` (16 open decisions); added a "Design checks" rule to CLAUDE.md. | N |
