# SettleIn: Ideathon Round Brief

> ℹ️ **Update 2026-10-17 evening (D-26):** this brief was written for the ideathon round, when login was planned on Supabase Auth. The built app does login in our own FastAPI backend (bcrypt password hashes, 6-digit code by email, JWT tokens) with SQLAlchemy tables (SQLite locally, Supabase PostgreSQL via `DATABASE_URL`). Routes now start with `/api/`. For the current build see [PLAN.md](PLAN.md), [PROTOTYPE.md](PROTOTYPE.md) and [appdocs/S1-S2-login.md](appdocs/S1-S2-login.md).


**Team MOSAIC, PES University · Mystara 2.0 · Open Innovation track**
*Find your way. Find your people. Feel at home.*

This is our one-stop document for the ideathon round. It explains the problem, the solution, the UI/UX framework, the technical framework of every layer, the architecture, the database tables and how they relate, and how we will present the prototype.
It follows the pitch deck (`docs/SettleIn by MOSAIC– Mystara 2.0 .pptx`), [REQUIREMENTS.md](REQUIREMENTS.md) and the agreed decisions in [DECISIONS.md](DECISIONS.md) (D-1 to D-25). The database is specified in [DATABASE.md](DATABASE.md). Requirement IDs such as `AI-3` point to REQUIREMENTS.md.

---

## Contents
1. [The idea in one minute](#1-the-idea-in-one-minute)
2. [Problem](#2-problem)
3. [Solution: three pillars, six features](#3-solution-three-pillars-six-features)
4. [Why SettleIn and not Google Maps or ChatGPT](#4-why-settlein-and-not-google-maps-or-chatgpt)
5. [Users and user journey](#5-users-and-user-journey)
6. [UI/UX framework](#6-uiux-framework)
7. [Technical framework, layer by layer](#7-technical-framework-layer-by-layer)
8. [System architecture](#8-system-architecture)
9. [Database design](#9-database-design)
10. [API design](#10-api-design)
11. [Trust, safety and privacy](#11-trust-safety-and-privacy)
12. [The prototype and how we present it](#12-the-prototype-and-how-we-present-it)
13. [Feasibility, roadmap and impact](#13-feasibility-roadmap-and-impact)
14. [Questions judges are likely to ask](#14-questions-judges-are-likely-to-ask)

---

## 1. The idea in one minute

**SettleIn is an AI companion that helps college freshers settle into Bengaluru, powered by tips that seniors write and verify.**

- **Who it's for:** first-year students arriving at PES University, many from other states, living in a hostel or PG for the first time.
- **What it does:** a personalised first-week plan, a map of places seniors recommend, an AI chat that answers *only* from senior-verified tips and official PES FAQs, an official Emergency Card, and a way to meet seniors and freshers from your home state.
- **What makes it different:** a **senior-verified local knowledge base** that grounds every AI answer (RAG). When there's no verified tip or official FAQ, it says so instead of guessing.
- **Cost to run:** ₹0 (free tiers of Supabase, Gemini, Vercel and Render).

## 2. Problem

> **Meet Priya.** Day 1 at PES. She needs a new SIM, a cheap mess and the right metro. Her hostel has no water, and she doesn't know who to tell. She asks 5 WhatsApp groups and gets 5 different answers.

| Pain | What happens today |
|------|--------------------|
| **Scattered help** | Answers are spread across WhatsApp groups, seniors and random posts, often conflicting or out of date |
| **Generic apps** | Google Maps and chatbots don't know the campus: which xerox shop is cheapest or which gate is closer |
| **Lost time** | The first weeks go into solving basics instead of settling in |
| **Loneliness** | Freshers from other states face a language barrier and don't know anyone from home |
| **Safety** | In an emergency, a new student doesn't know the warden's, campus security's or the anti-ragging helpline's number |

## 3. Solution: three pillars, six features

| Pillar | Feature | What it does | Requirements |
|--------|---------|--------------|--------------|
| **Settle**: find your way | **First 7 Days Plan** | Day-by-day checklist (Day 1 Arrive & settle … Day 7 Belong). Each task shows where to go, what to carry and the senior tip, linked to the map. Tasks are filtered for hostel or PG students | PL-1 to PL-4 |
| | **Student Map** | Senior-picked places near campus in 8 categories (Food & mess, Print & xerox, ATM & bank, Health, Daily needs, Laundry, Metro & bus, Safety). Each pin: walking time, senior tip, one-tap Directions | MP-1 to MP-5 |
| **Solve**: fix everyday problems | **Ask SettleIn** | AI chat that answers only from verified, recent senior tips and official PES FAQs, labels its sources, and says "no tip yet" when it doesn't know | AI-1 to AI-9 |
| | **Emergency Card** | Official numbers only (112, 108, campus security, warden/PG owner, health centre, nearest hospital, anti-ragging). Opens **without login**, works offline. Share my location, 3 personal contacts, what-to-do cards | EM-1 to EM-7 |
| **Belong**: find your people | **Senior Tips** | Seniors post tips from a Contribute tab, pinned to the exact place on the map; 3 other seniors must confirm a tip before the AI can quote it | ST-1 to ST-13 |
| | **Hometown Buddy** | Two lists: seniors to guide you (up to 3) and freshers from home (up to 5), matched by home state, language and branch. Say hi → accept → in-app chat, no phone numbers | BD-1 to BD-10 |

**Only Ask SettleIn uses AI.** Every other feature works without it, so the app still works if the AI is slow or down (TE-6).

## 4. Why SettleIn and not Google Maps or ChatGPT

| | Google Maps | ChatGPT | **SettleIn** |
|---|---|---|---|
| Understands any question | No | Yes | **Yes** |
| Knows the campus surroundings | Partly | No | **Yes** |
| Student tips and prices | No | No | **Yes** |
| Plans your first week | No | Generic | **Personalised** |
| Connects you with people from home | No | No | **Yes** |
| Tips verified by seniors | No | No | **Yes** |

**Our edge:** ChatGPT can make things up. SettleIn's AI is only allowed to use tips that three seniors have confirmed in the last 90 days, plus official PES FAQs our team collected, and it shows which ones it used.

## 5. Users and user journey

### Two kinds of users, one app (D-2)
| User | Who | How the app knows | What they see |
|------|-----|-------------------|---------------|
| **Fresher** | First-year student | SRN year is `UG26` (e.g. `PES1UG26CS001`), verified through `PES1UG26CS001@stu.pes.edu` | Home, First 7 Days, Student Map, Ask SettleIn, Senior Tips, Hometown Buddy, Emergency Card |
| **Senior** | 2nd year or above | SRN year is `UG25` or older | Everything above **plus the Contribute tab**: Add tip, Help verify, My tips, buddy requests |
| **Anyone, not logged in** | | | Login / Register and the **Emergency Card** only |

### Journey: from confused to confident
```mermaid
flowchart LR
    A[Register<br/>SRN + password<br/>code sent to SRN@stu.pes.edu] --> B[Tell us about you<br/>hostel/PG, home state,<br/>languages, branch, buddy opt-in]
    B --> C[Get your 7-day plan<br/>filtered for hostel or PG]
    C --> D[Ask anything<br/>answer from verified tips]
    D --> E[Act and connect<br/>map pin · senior tip · buddy chat]
    E -.-> C
    X[[Emergency Card<br/>one tap from every screen,<br/>even before login]]
```

### How a tip reaches a fresher
```mermaid
flowchart LR
    P[Senior posts a tip<br/>status: Unverified] --> V[3 other seniors<br/>vote True]
    V --> VB[Verified badge]
    VB --> AI[Ask SettleIn<br/>can quote it]
    P -.->|3 x Not true / Outdated / Report| H[Hidden until<br/>team review]
    VB -.->|no new True vote<br/>for 90 days| O[May be outdated<br/>AI stops using it]
```

## 6. UI/UX framework

### 6.1 Design principles
| Principle | What it means in the app |
|-----------|--------------------------|
| **Calm, not crowded** | A nervous fresher should see one clear next step. Soft greens, lots of white space, one main button per card |
| **Mobile-first** | Freshers use phones. Every screen is designed at phone width first, then widened for laptop |
| **Safety is always one tap away** | A red **Emergency** button sits in the top bar on every screen, including the login page |
| **Show where answers come from** | Every AI answer lists its source tips, the senior's name and year, and "Verified by N seniors" |
| **Honest when unsure** | "No senior tip on this yet" instead of a made-up answer; "May be outdated" badges on old tips |
| **Privacy by default** | No phone numbers or social handles anywhere; buddy chat stays inside the app |
| **Plain language** | Short labels ("Say hi", "Help verify", "Show on map"), no jargon |

### 6.2 Visual design system
Taken from the existing `Frontend/src/App.css`, so the prototype and the final app look the same.

| Token | Value | Used for |
|-------|-------|----------|
| Primary | `#294b3b` (deep green) | Sidebar, main buttons, headings |
| Primary light | `#e8efe5` / `#f1f5ed` | Card backgrounds, active nav item |
| Background | `#f8f8f4` (cream) | Page background |
| Text / muted | `#27372f` / `#7b867d` | Body text / secondary text |
| Accent | `#f7ecd0` / `#946b25` (amber) | Badges such as "Verified", highlights |
| Emergency | Red | Emergency button and card only, so red always means "help" |
| Pillar colours | Settle, Solve, Belong each get their own card colour | Lets users recognise the pillar at a glance |

Components reused everywhere: **Card**, **Badge** (Verified / Unverified / May be outdated / Senior / Fresher), **Chip** (category filters, follow-up questions), **Primary button**, **Bottom sheet / side panel** (map pin details), **Chat bubble**.

### 6.3 Information architecture (sitemap)
```mermaid
flowchart TD
    Start{Logged in?}
    Start -->|No| Auth[Login / Register]
    Start -->|No| EC[Emergency Card]
    Auth --> Code[Enter 6-digit code<br/>sent to PES email]
    Code --> Onb[Onboarding: Tell us about you]
    Onb --> Home
    Start -->|Yes| Home[Home dashboard]
    Home --> P7[First 7 Days]
    Home --> Map[Student Map]
    Home --> Ask[Ask SettleIn]
    Home --> Tips[Senior Tips]
    Home --> Buddy[Hometown Buddy]
    Home --> EC
    Buddy --> Chat[Buddy chat]
    Home --> Con[Contribute<br/>seniors only]
    Con --> AddTip[Add tip]
    Con --> Verify[Help verify]
    Con --> MyTips[My tips]
    Con --> Req[Buddy requests]
    P7 -.Show on map.-> Map
    Ask -.Show on map.-> Map
    Ask -.emergency question.-> EC
```

### 6.4 Key screens (wireframes, phone width)
These are low-fidelity layouts. Anushka turns them into the final screen designs; the slide 7 mockups are the reference.

**Home dashboard**
```
┌────────────────────────────────┐
│ ☰ SettleIn          [EMERGENCY]│
│ Hi Priya 👋  Fresher · CSE     │
│ Day 2 of 7 · 5/8 tasks done    │
├────────────────────────────────┤
│ SETTLE  First 7 Days        →  │
│ SETTLE  Student Map         →  │
│ SOLVE   Ask SettleIn        →  │
│ SOLVE   Emergency Card      →  │
│ BELONG  Senior Tips         →  │
│ BELONG  Hometown Buddy      →  │
└────────────────────────────────┘
```

**First 7 Days**
```
┌────────────────────────────────┐
│ Your First 7 Days   [EMERGENCY]│
│ [D1][D2][D3][D4][D5][D6][D7]   │
│ Day 2 · Campus basics          │
│ ☑ Collect your ID card         │
│ ☐ Walk to your classes         │
│   📍 Where: Main block, Gate 1 │
│   🎒 Carry: admission letter   │
│   💬 Senior tip: go before 10am│
│   [Show on map]                │
│ ☐ Log in to college portal     │
└────────────────────────────────┘
```

**Student Map**
```
┌────────────────────────────────┐
│ Student Map         [EMERGENCY]│
│ (Food)(Print)(Health)(Metro)…  │
│ ┌────────────────────────────┐ │
│ │      📍     📍             │ │
│ │  📍    [PES campus]   📍   │ │
│ │           📍               │ │
│ └────────────────────────────┘ │
│ Pharmacy · 5 min walk          │
│ Senior tip: open till 11 PM    │
│ [Directions ↗]                 │
└────────────────────────────────┘
```

**Ask SettleIn**
```
┌────────────────────────────────┐
│ Ask SettleIn        [EMERGENCY]│
│        Where can I print near ▶│
│        campus?                 │
│ ◀ Xerox shop near Gate 2,      │
│   ₹1/page, open till 9 PM.     │
│   Sources: tip by Anjali,      │
│   3rd yr · Verified by 3 ✓     │
│   [Show on map] (Open Sunday?) │
│ ┌──────────────────────┐ [Ask] │
│ │ Ask anything…        │       │
│ └──────────────────────┘       │
└────────────────────────────────┘
```

**Hometown Buddy**
```
┌────────────────────────────────┐
│ Hometown Buddy      [EMERGENCY]│
│ SENIORS TO GUIDE YOU (max 3)   │
│ (AK) Anjali · 3rd yr · CSE     │
│      Kerala · Malayalam [Say hi]│
│ FRESHERS FROM HOME (max 5)     │
│ (RM) Rahul · Fresher · ECE     │
│      Kerala · Malayalam  [Chat]│
│ Chat opens after they accept.  │
│ No phone numbers shared.       │
│ [Report] [Block] [Anti-ragging]│
└────────────────────────────────┘
```

**Emergency Card** (opens without login)
```
┌────────────────────────────────┐
│ 🚨 Emergency Card              │
│ [112 Emergency]  [108 Ambulance]│
│ [Campus security] [Warden/PG]  │
│ [Health centre] [Nearest hosp.]│
│ [Anti-ragging helpline]        │
│ My contacts: Amma · Appa · +   │
│ [📍 Share my location]         │
│ What to do: Medical · Lost     │
│ phone · Ragging · Unsafe night │
└────────────────────────────────┘
```

**Contribute** (seniors only): tabs **Add tip** (category, optional place, text) · **Help verify** (tip cards with True / Not true / Outdated) · **My tips** (edit; editing resets votes) · **Buddy requests** (Accept / Decline, counter "2 of 3 freshers").

### 6.5 UX details that matter
- **Empty states:** "No senior tip on this yet. Ask a senior in Hometown Buddy?" rather than a blank screen.
- **Loading and errors:** the chat shows "Thinking…"; if the AI fails, it lists the matching tips: "Here's what seniors say:".
- **Accessibility:** large tap targets for phone numbers, text labels next to icons, colour is never the only signal (badges also have words).
- **Trust line:** every tip shows "Student experience, not official advice" (ST-11).

## 7. Technical framework, layer by layer

| Layer | Framework / tool | Why we chose it | What we rejected |
|-------|------------------|-----------------|------------------|
| **Frontend** | **React 19 + Vite**, plain CSS | Component-based UI, fast dev server, the team knows HTML/CSS/JS. Plain CSS saves setup time (A-1) | Tailwind + shadcn/ui (on slide 10; skipped to save time) |
| **Navigation** | React `useState` (`activePage`) | Simplest way to switch pages for a demo (A-4) | `react-router-dom` (can be added later) |
| **Maps** | **react-leaflet + OpenStreetMap** | Free, no API key, works in the browser | Google Maps JS API (needs billing) |
| **Backend** | **Python + FastAPI** | Python is the team's strongest language; FastAPI gives automatic API docs at `/docs` | Node/Express, Django (heavier) |
| **Database** | **Supabase (PostgreSQL)** via the `supabase` Python client | Real relational database with foreign keys and views; free tier; hosted in Mumbai | Firebase (no SQL relations), local SQLite (not shared) |
| **Login** | **Supabase Auth** (email + password), called only by the backend | Passwords are stored securely hashed by Supabase, never in our tables (D-1, D-17) | Building our own password storage |
| **AI** | **Google Gemini Flash API** | Fast, has a free tier, good at short grounded answers | Self-hosted model (too slow to set up) |
| **AI method** | **RAG** (retrieval-augmented generation) | The AI only sees tips we fetched from our database, so its answers are grounded and checkable | Letting the AI answer from its own knowledge |
| **Local data** | JSON files in the frontend: `emergency.json`, `plan.json` | Emergency Card must work offline and before login (A-3); the plan is fixed content | Storing them in Supabase |
| **Hosting** | **Vercel** (frontend) + **Render** (backend) | Free tiers, total cost ₹0 (localhost demo is the backup) | Paid hosting |
| **Version control** | Git + GitHub (private repo) | Team collaboration | |

**Key rule (A-2):** the browser talks **only** to our FastAPI backend. It never talks to Supabase or Gemini directly, so the secret keys stay on the server.

## 8. System architecture

### 8.1 Big picture
```mermaid
flowchart LR
    subgraph Browser["Student's phone / laptop"]
        UI[React app<br/>Vite · plain CSS]
        LOCAL[(Local data<br/>emergency.json · plan.json<br/>checkboxes, personal contacts<br/>in localStorage)]
        UI --- LOCAL
    end
    subgraph Server["FastAPI backend (Render)"]
        API[REST routes<br/>/auth · /me · /places · /tips<br/>/ask · /buddies · /messages]
        RULES[Rules<br/>senior check · one vote each<br/>max 3 freshers · chat privacy]
        RAG[Ask pipeline<br/>emergency check → match tips → Gemini]
        API --- RULES
        API --- RAG
    end
    subgraph Supabase["Supabase (Mumbai)"]
        AUTH[Supabase Auth<br/>accounts + passwords]
        DB[(PostgreSQL<br/>students · places · tips<br/>tip_votes · official_faqs<br/>buddy_requests · messages<br/>buddy_reports)]
        SMTP[Team Gmail sender<br/>6-digit codes]
        AUTH --> SMTP
    end
    GEM[Google Gemini Flash]
    MAPS[OpenStreetMap tiles]

    UI -- "fetch + session token" --> API
    API -- supabase-py --> AUTH
    API -- supabase-py --> DB
    RAG -- "top 6 verified tips + official FAQs" --> GEM
    UI -- map tiles --> MAPS
```

*Restaurant analogy for judges:* React is the dining area, FastAPI is the kitchen, PostgreSQL is the storeroom, and Gemini is the expert chef who may only cook with what's in the storeroom.

### 8.2 How a user is identified
1. **Register (D-19):** the student types **SRN + password**; the email `<SRN>@stu.pes.edu` fills itself in. `POST /auth/register` checks the SRN format (`PES1UG26CS001`), that the SRN is unused and the password rule (8+ characters, letters and digits). Supabase Auth creates the account and emails a **6-digit code** to the PES inbox.
2. **Verify:** `POST /auth/verify` sends the code. If it's right, the backend creates the `students` row (or links a seeded row with that SRN, D-22) through its `user_id` and logs the student in. Only the owner of that college inbox can get this far.
3. **Log in:** `POST /auth/login` (SRN or PES email + password) returns a **session token**. The frontend keeps it and sends it with every request (`Authorization: Bearer <token>`).
4. **Every request:** the backend asks Supabase Auth "whose token is this?", gets the user id, and loads their `students` row. Senior or fresher comes from the SRN year.

### 8.3 How an Ask SettleIn answer is made (D-10, D-20)
The backend searches **two sources**: verified senior tips and official PES FAQs. Gemini is not trained on them; it only sees the few that match each question.
```mermaid
sequenceDiagram
    actor F as Fresher
    participant R as React chat page
    participant A as FastAPI /ask
    participant D as Supabase (tip_status + official_faqs)
    participant G as Gemini Flash
    F->>R: "Where can I print near campus?"
    R->>A: POST /ask {question} + token
    A->>A: 1. Emergency words? → reply "Open Emergency Card"
    A->>A: 2. Keywords → category (print, xerox, photocopy → Print)
    A->>D: 3. Fetch verified, recent tips + official FAQs matching the category / words
    D-->>A: matching tips and FAQs
    alt nothing matches
        A-->>R: "No senior tip or official answer yet" (Gemini not called)
    else tips found
        A->>A: 4. Keep the best 6 (FAQs first for college rules)
        A->>G: 5. "Answer ONLY using these tips and FAQs; FAQ wins if they disagree" + question
        alt Gemini answers
            G-->>A: short answer
            A-->>R: answer + 6. sources (📘 FAQ / 💬 tip) + 7. "Show on map"
        else Gemini fails
            A-->>R: 8. the matching FAQs and tips, listed
        end
    end
    R-->>F: answer with source tips and buttons
```

## 9. Database design

> **Status:** final design for **step 0.7**. The full column-by-column version is [DATABASE.md](DATABASE.md); this section summarises it. It follows D-1, D-4, D-5, D-7, D-8, D-9, D-17, D-19 (PES email), D-20 (official FAQs), D-21 (senior pins) and the database review D-22 to D-25.

### 9.1 What is stored where
| Data | Where | Why |
|------|-------|-----|
| Accounts, emails, passwords, 6-digit email codes | **Supabase Auth** (`auth.users`) | Securely hashed; never in our tables. The email is always `<SRN>@stu.pes.edu` (D-19) |
| Student profiles, places, tips, votes, official FAQs, buddy requests, messages, reports | **Supabase PostgreSQL** (our 8 tables) | Shared between all users, needs relations and rules |
| Emergency numbers, what-to-do cards | `Frontend/src/data/emergency.json` | Must work offline and before login; official numbers only |
| 7-day plan tasks | `Frontend/src/data/plan.json` | Fixed content written by the team |
| Plan checkboxes, 3 personal emergency contacts | Browser `localStorage` | Personal to one phone (D-25) |
| Shared location | Nowhere | Read once and sent by the student through WhatsApp; never reaches our server (D-11) |

### 9.2 Entity-relationship diagram
```mermaid
erDiagram
    AUTH_USERS |o--o| STUDENTS : "verified login (user_id)"
    STUDENTS ||--o{ TIPS : writes
    PLACES |o--o{ TIPS : "is linked to"
    STUDENTS |o--o{ PLACES : "adds (added_by)"
    TIPS ||--o{ TIP_VOTES : receives
    STUDENTS ||--o{ TIP_VOTES : casts
    STUDENTS ||--o{ BUDDY_REQUESTS : "sends / receives"
    BUDDY_REQUESTS ||--o{ MESSAGES : "is the conversation of"
    STUDENTS ||--o{ MESSAGES : sends
    STUDENTS ||--o{ BUDDY_REPORTS : "reports / is reported"

    AUTH_USERS {
        uuid id PK "managed by Supabase Auth"
        text email "SRN@stu.pes.edu"
        text encrypted_password "hashed, never read by us"
    }
    STUDENTS {
        bigint id PK
        uuid user_id FK "auth.users.id, set after code check"
        text srn UK "PES1UG26CS000"
        int join_year "generated from the SRN"
        text name
        text branch
        text stay_type "hostel or pg"
        text home_state
        text_array languages
        bool buddy_opt_in
        timestamptz onboarded_at
    }
    PLACES {
        bigint id PK
        text name
        text category "Campus + 8 map categories"
        float latitude
        float longitude
        int walk_minutes
        text senior_tip
        bigint added_by FK "students.id, empty = team place"
    }
    TIPS {
        bigint id PK
        bigint author_id FK "students.id"
        bigint place_id FK "places.id, optional"
        text category "one of 11 tip categories"
        text title
        text body
        timestamptz edited_at
    }
    TIP_VOTES {
        bigint id PK
        bigint tip_id FK
        bigint voter_id FK
        text vote "true, not_true, outdated, report"
        timestamptz voted_at
    }
    OFFICIAL_FAQS {
        bigint id PK
        text question
        text answer
        text topic
        text_array keywords
        text source_url
        date checked_on
    }
    BUDDY_REQUESTS {
        bigint id PK
        bigint from_student_id FK
        bigint to_student_id FK
        text status "pending, accepted, declined, blocked"
        timestamptz responded_at
    }
    MESSAGES {
        bigint id PK
        bigint request_id FK
        bigint sender_id FK
        text body "1-1000 characters"
    }
    BUDDY_REPORTS {
        bigint id PK
        bigint reporter_id FK
        bigint reported_id FK
        text reason
    }
```

### 9.3 The tables in one line each
| Table | One row is… | Key rules |
|-------|-------------|-----------|
| `students` | a student's profile | SRN unique and in PES format; `user_id` set only after the 6-digit code is verified; seeded seniors claim their row by verifying (D-22) |
| `places` | a map pin | 8 map categories + `Campus`; `added_by` empty for team places; senior pins within 2 km of campus (D-21) |
| `tips` | a senior tip | seniors only; 11 tip categories (D-23); optional place |
| `tip_votes` | one person's vote on one tip | one vote per person per tip, never on your own; voting again replaces it |
| `official_faqs` | an official PES answer | source link and date checked required; team-only; never a tip (D-20) |
| `buddy_requests` | a "Say hi", and once accepted, the conversation | one per pair; seniors can't send first; max 3 freshers per senior |
| `messages` | one chat message | only the two people in the conversation can read or send |
| `buddy_reports` | a report against a student | a reported student leaves the buddy pool |

### 9.4 Rules calculated, not stored (views)
A **view** is a saved query that looks like a table, so nothing has to be kept in sync.
- **`tip_status`:**
  - `status` = **hidden** if 3 or more Not true / Outdated / Report votes
  - else **verified** if 3 or more True votes and the newest True vote is within 90 days
  - else **outdated** if 3 or more True votes ("May be outdated")
  - else **unverified**
  - Votes on your own tip never count.
  - **Editing a tip deletes its True / Not true / Outdated votes but keeps reports** (D-5).
  - Ask SettleIn reads only `verified` tips, plus `official_faqs`.
- **`map_places`:** team places, plus senior pins whose tip is verified (D-21).
- **`student_profiles`:** adds `in_buddy_pool` (opted in, onboarded, not reported). Senior or fresher is worked out in the backend from `join_year` and one setting, `FRESHER_YEAR = 2026` (D-19).

### 9.5 Relationships in plain words
- A **verified login account** is linked to exactly **one student profile**. Seeded seniors have a profile before they have an account.
- A **student** writes **many tips**; a **place** can have **many tips**; a tip has **zero or one place**.
- **Tips ↔ students** is many-to-many through **`tip_votes`** (once per pair).
- **Students ↔ students** is many-to-many through **`buddy_requests`** and **`buddy_reports`**.
- An accepted **buddy request** has **many messages**.
- **`official_faqs`** stands alone.

### 9.6 Security
- **Row Level Security is on for every table, with no policies** (A-7), so nobody can read or write the data directly from the internet. Only our backend, using the secret key, can.
- The secret key lives in `Backend/.env` (gitignored) and never reaches the browser.
- Privacy rules (own conversations only, own tips only) are checked in the backend on every request.

### 9.7 What later features need (no redesign)
| Later feature (roadmap) | What changes |
|-------------------------|--------------|
| Forgot password | Same email setup as D-19; one more page |
| Moderator dashboard / moving pins | Reads `tip_status`, `tip_votes`, `places.added_by`; maybe a `reviewed_at` column |
| Buddy request alerts | Reads `buddy_requests` where `status = 'pending'` |
| Hostel and PG reviews, clubs and events | New tables linked to `students` |
| More colleges and cities | A `colleges` table, plus a `college_id` on `students`, `places` and `tips` |

## 10. API design
All routes are served by FastAPI; interactive docs are at `http://localhost:8000/docs`. 🔒 = needs the session token.

| Method | Route | What it does | Feature |
|--------|-------|--------------|---------|
| GET | `/health`, `/health/db` | Is the backend / database up? | Setup |
| POST | `/auth/register` | SRN + password → account in Supabase Auth, 6-digit code emailed to `<SRN>@stu.pes.edu` | Accounts |
| POST | `/auth/verify` | SRN + code → `students` row created, session token | Accounts |
| POST | `/auth/resend-code` | Send a new code (after 60 s) | Accounts |
| POST | `/auth/login` | SRN or PES email + password → session token | Accounts |
| POST | `/auth/logout` 🔒 | End the session | Accounts |
| GET | `/me` 🔒 | My profile + `is_senior` | Accounts |
| PUT | `/me` 🔒 | Save onboarding answers | Onboarding |
| GET | `/places?category=` 🔒 | Map places (from `map_places`) | Student Map |
| GET | `/places/search?q=&near=` 🔒 | Existing places for the Add tip picker, nearest first | Contribute |
| GET | `/tips?category=` 🔒 | Tips with status and badges (hidden ones left out) | Senior Tips |
| POST | `/tips` 🔒 | Add a tip (seniors only), with an existing `place_id` **or** a new pin (name, category, lat, lng; within 2 km) | Contribute |
| PUT | `/tips/{id}` 🔒 | Edit own tip (resets votes) | Contribute |
| POST | `/tips/{id}/vote` 🔒 | True / Not true / Outdated / Report | Contribute, Senior Tips |
| GET | `/tips/to-verify` 🔒 | Tips this senior can still vote on | Help verify |
| POST | `/ask` 🔒 | Question → answer + labelled sources: tips and official FAQs (D-10, D-20) | Ask SettleIn |
| GET | `/buddies` 🔒 | Two match lists: seniors (≤3), freshers (≤5) | Hometown Buddy |
| POST | `/buddies/{id}/request` 🔒 | Say hi | Hometown Buddy |
| GET | `/buddy-requests` 🔒 | My incoming and outgoing requests | Buddy, Contribute |
| POST | `/buddy-requests/{id}/accept` · `/decline` 🔒 | Respond to a request | Buddy, Contribute |
| GET | `/buddy-requests/{id}/messages?after=` 🔒 | New messages in my conversation | Buddy chat |
| POST | `/buddy-requests/{id}/messages` 🔒 | Send a message | Buddy chat |
| POST | `/buddies/{id}/report` 🔒 | Report & Block | Hometown Buddy |

The Emergency Card and 7-day plan need no API: their data is in the frontend.

## 11. Trust, safety and privacy
| Risk | How SettleIn handles it |
|------|-------------------------|
| Fake accounts or pretending to be a senior | Email must be `<SRN>@stu.pes.edu` and proven with a 6-digit code; one account per SRN; password of 8+ characters with letters and digits (D-19) |
| Wrong pins on the map | Pins only within 2 km of campus; new pins hidden until the tip is Verified; reviewers see the pin (D-21) |
| Wrong or fake tips | Only seniors post; name and year always shown; 3 other seniors must confirm; one vote each, never your own; editing resets votes |
| Old tips | No new confirmation for 90 days → "May be outdated" and the AI stops using it |
| Bad tips | 3 Not true / Outdated / Report votes hide a tip until the team reviews it |
| AI making things up | RAG with a strict instruction; only verified tips and official PES FAQs; "no tip yet" without calling the AI; every source labelled under the answer |
| Emergencies | Emergency questions skip the AI and show the Emergency Card; numbers are official and team-checked, never from AI or tips |
| Ragging or harassment through buddy chat | Opt-in only; seniors never message first and take at most 3 freshers; no phone numbers; Report & Block; anti-ragging helpline one tap away |
| Data leaks | Secret keys only on the server; RLS blocks direct database access; passwords only in Supabase Auth; location never stored |

## 12. The prototype and how we present it

### 12.1 What the prototype is
An **interactive Figma prototype** (D-18), updated for D-19 to D-21: clickable phone screens covering all six features, **both views** (fresher and senior) and the Emergency Card. It uses the same colours and fonts as the React app.
**File:** https://www.figma.com/design/3FnZ5zfbmkz2fwGnXCU1Nc. How to present it: [appdocs/ideathon-figma-prototype.md](appdocs/ideathon-figma-prototype.md).

### 12.2 Interface we present on
| What judges see | Tool | Why |
|-----------------|------|-----|
| **The prototype** | **Figma Present mode** (▶), device set to iPhone, on the projected laptop. Three flows: Fresher journey, Senior features, Emergency Card | Judges click through every feature and both views; nothing depends on the backend or the AI working |
| **The working app** (as it gets built) | The React app in Chrome at phone size | Shows the parts that already really work |
| **The story** | The pitch deck in **PowerPoint** (`docs/SettleIn by MOSAIC– Mystara 2.0 .pptx`) | Already made, with speaker notes |
| **Architecture and database** | The diagrams in this file (Mermaid; they render on GitHub, or in VS Code's Markdown preview with the "Markdown Preview Mermaid Support" extension), exported as images into the deck | One source for the diagrams |
| **Backup** | Screenshots and a short screen recording of the demo | In case the Wi-Fi or laptop fails (step 5.5) |

### 12.3 Demo script (about 3 minutes, follows "Meet Priya")
1. **Before login:** tap the red **Emergency** button: official numbers, Share my location. *"Works even before you log in."*
2. **Register as Priya** (`PES1UG26CS001`, fresher): the email `PES1UG26CS001@stu.pes.edu` fills itself in → enter the 6-digit code → onboarding: hostel, Kerala, Malayalam, CSE, buddy opt-in → Home.
3. **First 7 Days:** Day 1 tasks, tick one off → **Show on map**.
4. **Student Map:** filter Print → pin → walking time, senior tip → Directions.
5. **Senior posts a tip:** log in as a senior → Contribute → Add tip (Print) → **drop the pin on the exact shop** (or use my current location).
6. **Three seniors confirm it** (3 demo senior accounts) → badge turns **Verified** (D-15).
7. **Priya asks** "Where can I print near campus?" → the answer **cites the new tip**, with "Verified by 3 seniors" and Show on map.
8. **Priya asks** "I lost my ID card, what do I do?" → answer from a **📘 Official PES FAQ** with its link. Then something with no tip → "No senior tip or official answer yet." *"It never guesses."*
9. **Hometown Buddy:** Priya says hi to a senior from Kerala → senior accepts → first message. *"No phone numbers shared."*
10. Close on the human message: **"Every fresher deserves a friend on day one."**

## 13. Feasibility, roadmap and impact

### Feasibility
- **Team of five with clear owners:** Nanditha (team lead, backend, project design), Chag Dhaarmi (maps and data, project design), Anushka (backend), Avani (frontend), Samaira (AI, database). *(Roles updated 2026-11-09.)* Step-by-step plan in [PLAN.md](PLAN.md).
- **Already working:** React frontend shell, FastAPI backend, frontend ↔ backend connection, Supabase project (steps 0.0 to 0.6).
- **Data ready before the event:** ~20 real senior tips, ~15 map places, 3–4 plan tasks per day (D-14).
- **Safe demo:** only the chat uses AI, and it has a no-AI fallback.

### Roadmap
| Now (24-hour MVP) | Next | Later |
|-------------------|------|-------|
| All 6 features, PES-email login with a code, official PES FAQs in the chat, seniors pin tips on the map, onboarding, fresher/senior views | Forgot password, moderator dashboard, buddy request alerts, live transport routes, hostel and PG reviews, clubs and events hub | Snap & Ask (photo help), live location SOS, voice and regional languages, more colleges and cities |

### Impact
- **Freshers** settle in faster and feel less alone.
- **Seniors** share what they know once and help every batch after them.
- **Colleges and cities** can adopt SettleIn by adding their own knowledge base.

## 14. Questions judges are likely to ask
| Question | Answer |
|----------|--------|
| How do you stop wrong tips? | Only seniors post, name always shown, 3 other seniors confirm, one vote each, 3 reports hide it, 90-day expiry. See section 11 |
| How do you know who's a senior? | From the year in the SRN (`UG25` or older). The email must be that SRN's `@stu.pes.edu` address, proven with a 6-digit code, so nobody can pretend |
| Does the AI know college rules? | Yes, from official PES FAQs our team collected, each with its source link. They're labelled "Official", separate from senior tips |
| How do seniors put a tip on the right spot? | Pick an existing place, drop and drag a pin, or use their current location; within 2 km of campus; the pin goes live only after 3 seniors verify the tip |
| What if the AI is down? | The chat lists the matching senior tips instead; every other feature uses no AI |
| Why not just ChatGPT? | It doesn't know the campus and can make things up. Ours answers only from verified local tips and official PES FAQs, and shows its sources |
| Isn't buddy chat risky? | Opt-in, seniors can't message first, max 3 freshers per senior, no phone numbers, Report & Block, anti-ragging helpline one tap away |
| Why is the Emergency Card not in the database? | It must work offline and before login, and its numbers must never come from AI or users |
| How does it scale to other colleges? | Add a `colleges` table and a college id on students, places and tips; nothing else changes (section 9.7) |
| What does it cost? | ₹0 on free tiers |

---

## Decisions
- **D-18 (decided 2026-10-17):** the ideathon prototype is an interactive Figma prototype; the React app keeps being built from PLAN.md.
- **Database design (section 9):** final version in [DATABASE.md](DATABASE.md), merged on 2026-10-17 with the database review (D-22 to D-25: separate `user_id`, 11 tip categories, matching in Python, checklist in the browser; D-5 revised). It is run in Supabase in step 0.7.
- **D-19, D-20, D-21 (decided 2026-10-17):** PES-email login with a 6-digit code; official PES FAQs as a labelled source; seniors set exact tip locations. Details in [DECISIONS.md](DECISIONS.md).
- **A-8 (decided 2026-10-17):** the app keeps being built in the `SettleIn_0.1` repo during the hackathon.
