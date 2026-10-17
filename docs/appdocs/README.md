# SettleIn App Docs

One document per completed build step. Read them in order to see how the app was built from scratch.

## Index

| Step | Doc | Summary |
|------|-----|---------|
| 0.0 | [Frontend walkthrough](0.0-frontend-walkthrough.md) | How the React frontend is built (components, props, state, page switching); comments added |
| 0.1 | [Run the frontend](0.1-run-frontend.md) | Installing Node, `npm install`, `npm run dev`, ports; teammate checklist |
| 0.2 | [Git and GitHub](0.2-git-github.md) | First commit, private GitHub repo, push, daily git workflow, adding teammates |
| 0.4 | [Backend skeleton](0.4-backend-skeleton.md) | FastAPI + Uvicorn, virtual environment, `requirements.txt`, first route `GET /`, the `/docs` page |
| 0.5 | [Frontend calls the backend](0.5-frontend-calls-backend.md) | `fetch`, async/await, `useEffect`, CORS, `api.js`, `GET /health`, "Backend online" indicator |
| 0.6 | [Supabase project](0.6-supabase-project.md) | Creating the `settlein` project, publishable vs secret keys, `.env` and `.env.example` |
| Ideathon | [Figma interactive prototype](ideathon-figma-prototype.md) | 21 clickable screens (fresher + senior views, PES-email login, official FAQ answer, tip location picker), flows, how to present it |
| S0 | [Landing page like the prototype](S0-landing-page.md) | Prototype saved in `docs/PROTOTYPE.md`, 3-hour sprint plan, landing page (`pages/Landing.jsx`), navy/amber theme |
| S8 | [Deploy on Vercel](S8-deploy-vercel.md) | Two Vercel projects (Backend + Frontend), env vars, CORS, troubleshooting |
| S7 | [Log in with a code through Outlook](S7-otp-login.md) | "Email me a code" login, verify security fix, Outlook OAuth2 sender + one-time setup |
| S3–S6 | [The complete working app](S3-S6-full-app.md) | All features + mystery feature (faculty class tips), database from `docs/database`, Supabase SQL, demo logins for 3 roles |
| S1 + S2 | [Database, demo data and login](S1-S2-login.md) | SQLAlchemy tables, demo seed, SRN rules, bcrypt, 6-digit code (demo mode), JWT, Login/Register/Verify pages |

---

## Which template to use

| Kind of step | Examples | Template |
|--------------|----------|----------|
| **Code step**: writing or changing code | Emergency Card page, `/tips` API, Ask SettleIn | Template A |
| **Setup / operations step**: accounts, dashboards, installing, running, deploying | Supabase sign-up and project creation, running the SQL schema, Gemini API key, git/GitHub, Vercel/Render hosting | Template B |

Some steps are both (e.g. 0.6 creates the Supabase project *and* writes code to connect to it). In that case, use Template B first, then add the Template A sections for the code part.

> **Never paste real keys, passwords or `.env` values into these docs.** Write where they are stored instead, e.g. "saved in `Backend/.env` as `SUPABASE_KEY`".

---

## Template A: Code step

Copy this into a new file named `<step>-<short-name>.md`, e.g. `1.1-emergency-card.md`.

```markdown
# Step X.Y: <Title>

**Date/time:** ...
**Owner:** ...
**Status:** Done / Partly done

## Goal
What this step is meant to achieve, in 1–2 sentences, and why the app needs it.

## What we did
Numbered list of the actions taken, in order.

## Files created / changed
| File | Change | Why |
|------|--------|-----|

## New concepts explained
Short, plain-language explanation of each new idea (e.g. "What is an API route?").

## How it works
How data flows through this feature (e.g. React → FastAPI → Supabase → back).

## How to run and test
Exact commands and what you should see.

## Problems we hit and how we fixed them

## What judges might ask
1–3 likely questions with short answers.
```

---

## Template B: Setup / operations step

Copy this into a new file named `<step>-<short-name>.md`, e.g. `0.6-supabase-project.md`.

```markdown
# Step X.Y: <Title>

**Date/time:** ...
**Owner:** ...
**Status:** Done / Partly done

## Goal
What we are setting up and why the app needs it.

## Prerequisites
What you need before starting (an account, an installed tool, a previous step done).

## Account / sign-up (if any)
- Website: ...
- Signed up with: (e.g. GitHub login using the team account, not personal passwords)
- Plan: Free tier. Limits that matter for us: ...

## Steps (click-by-click or command-by-command)
1. Go to ... → click ...
2. Choose these settings:
   | Setting | Value we chose | Why |
   |---------|----------------|-----|
3. Run this command: `...` → you should see: `...`

## What was created
Resources that now exist (project name, region, database tables, URLs, repo link).

## Where secrets are stored
| Secret | Where it lives | Who has it |
|--------|----------------|------------|
(Names and locations only, never the actual values.)

## How to verify it worked
A quick check with the expected result (e.g. open http://localhost:8000/docs and see the routes).

## How to redo it from scratch
What a teammate does on a new laptop or after something breaks.

## Problems we hit and how we fixed them

## What judges might ask
1–3 likely questions with short answers (e.g. "Why Supabase?", "What does hosting cost?" → ₹0 on free tiers).
```
