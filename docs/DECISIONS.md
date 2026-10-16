# SettleIn Design Decisions

One entry per decision: what we chose, why, what we rejected, and what it means for later.
If a judge or teammate asks "why didn't you…?", the answer should be here.
Requirement IDs (ST-7, BD-2…) refer to [REQUIREMENTS.md](REQUIREMENTS.md); step numbers refer to [PLAN.md](PLAN.md).

---

## Decided

### Architecture and setup
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| A-1 | Plain CSS, no Tailwind/shadcn | Saves setup time; the existing UI is already plain CSS | Tailwind + shadcn (on slide 10) | None |
| A-2 | Frontend talks **only** to FastAPI, never to Supabase or Gemini, **including for login** | Keeps the Supabase secret key and Gemini key off the browser | Calling Supabase from React | Privacy rules are checked in the backend (D-9) |
| A-3 | Emergency Card data lives in the frontend (`emergency.json`) and opens **without login** | Must work offline and before login (EM-1, ID-6) | Storing it in Supabase | None |
| A-4 | Page switching with `useState`, no router | Simplest for a demo | `react-router-dom` (installed, unused) | Can add later without touching pages |
| A-5 | Repo `SettleIn_0.1`, private | Hackathon rules on pre-event code unknown | Public repo now | Make public at submission, or new repo at event |
| A-6 | ~~No login in the MVP~~ **Replaced by D-1** (2026-10-17): registration and login are built in the first phase | Team lead's decision | — | — |
| A-7 | Backend uses the Supabase secret key; RLS on with no policies | Only our backend can touch data | Publishable key + RLS policies | None |

### From the pitch-deck audit (decided 2026-10-17 by Nanditha)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-1 | **Registration and login in the first phase**: register with **any email + SRN + password**, then log in with email + password. Senior/fresher comes from the **year in the SRN** (`UG26` = fresher, `UG25` or older = senior). Uses **Supabase Auth**, called only by our backend. | Real accounts make "one vote each, never your own" and private chats trustworthy, and login is the base every other feature builds on | Typed name only; SRN without password; login later | Restricting to `@pes.edu` emails stays a "Next" idea and is a one-line check. Details: D-17 |
| D-2 | One app, two views: the **Contribute** tab (Add tip, Help verify, My tips, buddy requests to accept) shows only for seniors | As in the deck (S8n) | Separate senior app | None |
| D-3 | **Onboarding is core**, right after first login: name, hostel/PG, home state, languages, branch, buddy opt-in | Buddy matching and the personalised plan need it | Optional onboarding (old step 4.1) | None |
| D-4 | One **vote per person per tip**, never on your own tip. Seniors vote **True / Not true / Outdated**; anyone can **Report**. 3 True → Verified. 3 of Not true / Outdated / Report → hidden until the team reviews it in Supabase | Keeps slide 14's rules with one simple table | Separate confirm and report tables | Moderator dashboard (Next) can read the same table |
| D-5 | Tips have an `edited_at` time; only votes **after** the last edit count. Newest True vote older than **90 days** → "May be outdated", AI skips it. Calculated in a database view | Keeps ST-8 and ST-10 with nothing to keep in sync | Storing a "verified" flag | None |
| D-6 | **No tip text rules for now**: no 200-character limit, no blocking of phone numbers, links or UPI IDs | Keeps the build simple; Report (D-4) handles bad tips | Pattern checks in the backend | ⚠️ Slide 14 says "No numbers, links or UPI IDs": reword it before the pitch (step 5.4). Can be added later in one backend function |
| D-7 | **Places live in Supabase** from the start (`places` table, `GET /places`); tips can link to a place. The 7-day plan stays in JSON | Tips and "Show on map" need to point at places | Places in JSON until a cuttable later step | None |
| D-8 | Buddy rules, all built: opt-in; **list** of languages; match score home state 3, each shared language 2, branch 1; seniors max **3** accepted freshers; seniors **can't send the first** request; **Report & Block** (reported student leaves the pool); anti-ragging button opens the Emergency Card | As promised on slide 6 | Match on home state only | None |
| D-9 | Chat privacy is checked **in the backend** (only the two people in a conversation can read it). New messages appear by **asking every 3 seconds** (polling). Supabase Realtime stays optional | Follows A-2 (browser never talks to Supabase) | Realtime + RLS from the browser | ⚠️ Reword the slide 10 note (step 5.4) |
| D-12 | Map: the deck's **8 categories** (Food & mess, Print & xerox, ATM & bank, Health, Daily needs, Laundry, Metro & bus, Safety); metro stations and bus stops added by hand as places; **Directions** = Google Maps link | Matches slide 7 | Live OpenStreetMap transit query | None |
| D-13 | Each plan task is marked `all`, `hostel` or `pg`; the plan shows tasks matching the student's onboarding answer | Simple version of "personalised" (S9) | No personalisation | None |
| D-14 | **Data amounts stay as in TEAM_TASKS**: ~20 tips, ~15 places (spread over the 8 categories), 3–4 plan tasks per day. Sheet columns get small updates (SRN, languages, `for`, 8 categories) | Realistic for the time we have | Deck's 50 tips / 40 places / 25 tasks | ⚠️ Reword the slide 11 note (step 5.4) |
| D-15 | Demo shows **three** seniors confirming a tip (3 demo senior accounts, quick log out / log in), not two | The rule needs 3 confirmations | Changing the rule | ⚠️ Fix slide 11 note wording (step 5.4) |
| D-16 | **Owners stay as in PLAN.md** | Team lead's decision | Slide 2 notes' split | New steps get a proposed owner, changeable any time |
| D-10 | Ask SettleIn uses **all 8 parts** described below: emergency check, keyword-to-category matching, "no tip yet" without calling AI, top 6 tips, strict Gemini instruction, sources shown, "Show on map", no-AI fallback (decided 2026-10-17) | Keeps every AI promise in the deck; the fallback and "no tip yet" make the demo safe if Gemini fails | Gemini-only answer | "Show on map" (part 7) is the first to cut if short of time |
| D-11 | Emergency Card extras, all built: nearest hospital, 3 personal contacts in the browser, 4 what-to-do cards, **Share my location** (one-time location → WhatsApp link, never sent to our server) (decided 2026-10-17) | Matches slide 8; frontend-only, no new library | Leaving extras out | Live location SOS stays "Later" |
| D-17 | Login details, as in the table below: all pages except the Emergency Card need login; no confirmation email; no "forgot password" in the MVP; stay logged in until logout; SRN in PES format and unique; passwords only in Supabase Auth (decided 2026-10-17) | Demo-safe and simple | Email confirmation, password reset by email | Adding email confirmation or reset later is a Supabase setting plus one page |

---

## Details of D-10, D-11 and D-17

There are no open decisions right now. New ones go in a section "## Open" here.

### D-10 Ask SettleIn: how an answer is made (AI-2 to AI-7)
**What happens when a fresher asks "Where can I print near campus?":**

| # | What the app does | Why |
|---|-------------------|-----|
| 1 | **Emergency check.** If the question contains words like *accident, bleeding, ragging, harassed, unsafe*, it skips the AI and shows a big "Open Emergency Card" button | In an emergency, official numbers matter more than a chat answer (slide 7 notes) |
| 2 | **Find matching tips.** A small keyword list turns words into categories (*print, xerox, photocopy → Print*). The backend fetches tips in that category, plus tips whose text contains the question's words. **Only verified, recent, not-hidden tips** (D-4, D-5) | Gemini must only see trustworthy tips |
| 3 | **No match → stop.** If nothing matches, the answer is "No senior tip on this yet", without calling Gemini | Never guess (CLAUDE.md rule) |
| 4 | **Pick the best 6** (most keyword matches, then most True votes) | Short input keeps Gemini fast and focused |
| 5 | **Ask Gemini** with a strict instruction: "Answer only using these tips. If they don't answer the question, say there's no tip yet." | This is the "RAG" on slide 9: the AI's answer is grounded in our own data |
| 6 | **Show the sources** under the answer: the tips used, the senior who wrote each, and "Verified by N seniors" | Users and judges can see the answer isn't made up |
| 7 | **"Show on map" button** when a used tip is linked to a place (D-7) | Turns an answer into action (slide 7 mockup) |
| 8 | **If Gemini fails** (no key, slow, rate limit), show the matching tips themselves: "Here's what seniors say:" | The chat still works without AI (slide 10 notes) |

- **Decided:** build all 8. If time runs short, the "Show on map" button (7) is cut first.

### D-11 Emergency Card: how "Share my location" works (EM-6)
1. The student taps **Share my location**.
2. The browser asks: *"Allow SettleIn to know your location?"* → **Allow**.
3. The phone's GPS (or the laptop's Wi-Fi position) gives the location **once**: two numbers like `12.9345, 77.5352`.
4. The app makes a Google Maps link from them: `https://maps.google.com/?q=12.9345,77.5352`.
5. It opens **WhatsApp** with a ready message: *"I need help. My location: <link>"*. The student picks who to send it to (a friend, parent, warden) and presses send. On a laptop, WhatsApp Web opens instead.

**Good to know:**
- It's **not tracking**: the location is read once and goes only where the student sends it. It never reaches our backend or database. (Live tracking is the "Later" Live location SOS.)
- It needs internet for WhatsApp and only works on `localhost` or an `https` site (browser rule), so it's fine for both the demo and a deployed app.
- If the student taps "Block", the app explains how to allow location instead.

The other extras are simple:
- **Nearest hospital:** one more official number, from Chag's research.
- **3 personal contacts:** typed in and saved only in that browser.
- **4 what-to-do cards:** short fixed text.

- **Decided:** build all four extras. Share my location is about 30 lines of code and uses no new library.

### D-17 Login details (follow-ups from D-1)
| Question | Decided | Why |
|----------|-----|-----|
| Which pages need login? | **Everything except the Emergency Card**. Before login you see Login/Register and the red Emergency button | One simple rule; the plan, map and chat need the onboarding answers anyway |
| Confirmation email after registering? | **No**: the account works immediately | Supabase's free email sending allows only a few emails per hour; a demo must not depend on email |
| Forgot password? | **Not in the MVP** | Needs email sending (above). The team can reset a password in the Supabase dashboard |
| How long do you stay logged in? | Until you **log out**; the app renews the session in the background | Supabase sessions expire after 1 hour; a demo must not log people out halfway |
| SRN check | Must match the PES format (e.g. `PES1UG25CS123`) and be **unique**: one account per SRN | Senior status comes from it, so it must be readable and not shared |
| Where are passwords stored? | **Only in Supabase Auth**, which stores them securely hashed. Our tables never contain passwords | Never build our own password storage |
