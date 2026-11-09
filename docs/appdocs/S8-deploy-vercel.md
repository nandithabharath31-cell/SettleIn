# Step S8: Deploy SettleIn on Vercel

**Date/time:** 2026-10-18
**Owner:** Nanditha + Avani
**Status:** Code ready; deploy with the steps below

## Goal
A public link for judges: the React app and the FastAPI backend both on Vercel (free Hobby plan), using our Supabase database, Gemini and the team Gmail for codes.

## How it's laid out
```
Browser ──> https://settlein.vercel.app        (Vercel project 1: Frontend/, Vite build)
              │  fetch + login token, to VITE_API_URL
              ▼
           https://settlein-api.vercel.app    (Vercel project 2: Backend/, Python function)
              │                   │                │
              ▼                   ▼                ▼
         Supabase (DATABASE_URL)  Gemini       Gmail SMTP (codes)
```
Two Vercel projects from the **same GitHub repo**, each with its own **Root Directory**.

## Code changes for Vercel
| File | Change | Why |
|------|--------|-----|
| `Backend/vercel.json` | `builds` main.py with `@vercel/python`; `routes` every path to it (original path kept) | Works whatever the Framework Preset says |
| `Backend/app/db.py` | No `data/` folder unless using SQLite; on Vercel, a clear error if `DATABASE_URL` is missing | Vercel's disk is read-only |
| `Backend/main.py` | `ALLOWED_ORIGINS` setting for CORS | The deployed frontend's address must be allowed |
| `Frontend/.env.example` | New | Documents `VITE_API_URL` |
| `.gitignore` | `.vercel/` | Vercel CLI folder never committed |

## Steps
**0. Push the code to GitHub** (Vercel deploys from GitHub).

**1. Vercel account**
1. https://vercel.com/signup → **Continue with GitHub** (the account that owns the SettleIn repo) → allow access. Plan: **Hobby** (free).

**2. Backend project**
1. Vercel dashboard → **Add New… → Project** → find **SettleIn** → **Import**. (Not listed? Click **Adjust GitHub App Permissions** and give Vercel access to the repo.)
2. **Project Name:** `settlein-api`
3. **Root Directory:** click **Edit** → choose **`Backend`** → Continue.
4. **Framework Preset:** anything (**Other** or **FastAPI**): `Backend/vercel.json` decides how the backend is built. Vercel may show a note that project build settings don't apply; that's expected.
5. **Environment Variables** — add each one (copy the values from your `Backend/.env`; they stay secret in Vercel):
   | Name | Value |
   |------|-------|
   | `DATABASE_URL` | your Supabase pooler URI (port 6543 is fine) |
   | `JWT_SECRET` | a long random value (the same as `.env` is fine) |
   | `GEMINI_API_KEY` | your Gemini key |
   | `SMTP_USER` | the team Gmail address |
   | `SMTP_PASS` | the 16-letter Gmail app password |
6. **Deploy**. When it's done, copy the domain, e.g. `https://settlein-api.vercel.app`.
7. Check: open `https://settlein-api.vercel.app/api/health` → `{"status":"ok","database":"ok","email":"smtp"}`; `/docs` shows every route.

**3. Frontend project**
1. **Add New… → Project** → **SettleIn** again → **Import**.
2. **Project Name:** `settlein` (gives `https://settlein.vercel.app` if free).
3. **Root Directory:** **`Frontend`**. Framework Preset: **Vite** (detected; build `npm run build`, output `dist`).
4. **Environment Variable:** `VITE_API_URL` = `https://settlein-api.vercel.app` (your backend domain, **no `/` at the end**).
5. **Deploy** → copy the domain, e.g. `https://settlein.vercel.app`.

**4. Connect them**
1. Open the **settlein-api** project → **Settings → Environment Variables** → add `ALLOWED_ORIGINS` = `https://settlein.vercel.app` (frontend domain, no `/` at the end).
2. **Deployments** → newest → **⋯ → Redeploy** (settings only apply to a new deployment).

**5. Test the live app**
Open `https://settlein.vercel.app` → Log in → demo **Priya** → Home, Map, Ask SettleIn. Then **Email me a code** with a real PES email → the code arrives in PES Outlook.

From now on, every `git push` to `main` redeploys both projects automatically.

## Problems and fixes
| What you see | Fix |
|--------------|-----|
| Every address (even `/` and `/docs`) says `{"detail":"Not Found"}` | An old `vercel.json` *rewrite* sent every request to `/api/index`. Replaced by `builds` + `routes` to `main.py` (fixed 2026-10-18) |
| Vercel's own "404 NOT_FOUND" page and the deployment took ~2 s | Nothing was built (preset Other, no `vercel.json`). Fixed by `Backend/vercel.json` |
| `500 FUNCTION_INVOCATION_FAILED` right after deploying | The deployed code is older than the Vercel fixes (push first), or `DATABASE_URL` is missing: see **Logs** |
| App says "Can't reach the SettleIn server" | `VITE_API_URL` wrong (check it, redeploy the frontend), or `ALLOWED_ORIGINS` missing / has a trailing `/` (fix, redeploy the backend). Browser DevTools → Console shows "CORS" if it's the second |
| `/api/health` gives 500 | settlein-api → **Logs**. "DATABASE_URL is not set" → add it and redeploy |
| First request takes a few seconds | Normal "cold start" + Supabase in Tokyo; later requests are quick |
| Codes don't arrive | settlein-api → **Logs** → look for `EMAIL FAILED … reason`. If `SMTP_*` are missing, the app is in demo mode and the code is printed in these logs |
| Build fails on the backend | Logs show the line; usually a typo in an environment variable name |

## What judges might ask
- **Where is it hosted?** Frontend and backend on Vercel (free), data on Supabase PostgreSQL, AI on Gemini Flash.
- **Are keys safe?** All secrets are Vercel environment variables on the backend; the frontend only knows the backend's address.
