# SettleIn Design Decisions

One entry per decision: what we chose, why, what we rejected, and what it means for later.
If a judge or teammate asks "why didn't you…?", the answer should be here.
Requirement IDs (ST-7, BD-2…) refer to [REQUIREMENTS.md](REQUIREMENTS.md); step numbers refer to [PLAN.md](PLAN.md); the database design is in [DATABASE.md](DATABASE.md).

There are **no open decisions**. New ones go in a section "## Open" at the end of this file, and nothing is built on them until decided.

---

## Decided

### Architecture and setup
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| A-1 | Plain CSS, no Tailwind/shadcn | Saves setup time; the existing UI is already plain CSS | Tailwind + shadcn (on slide 10) | None |
| A-2 | Frontend talks **only** to FastAPI, never to Supabase or Gemini, **including for login** | Keeps the Supabase secret key and Gemini key off the browser | Calling Supabase from React | Privacy rules are checked in the backend (D-9) |
| A-3 | Emergency Card data lives in the frontend (`emergency.json`) and opens **without login** | Must work offline and before login (EM-1, ID-6) | Storing it in Supabase | None |
| A-4 | Page switching with `useState`, no router | Simplest for a demo | `react-router-dom` (installed, unused) | Can add later without touching pages |
| A-5 | Repo `SettleIn_0.1`, private | Hackathon rules on pre-event code unknown | Public repo now | Make public (or invite judges) at submission |
| A-6 | ~~No login in the MVP~~ **Replaced by D-1** (2026-10-17): registration and login are built in the first phase | Team lead's decision | — | — |
| A-8 | **Keep building in `SettleIn_0.1` at the hackathon** (decided 2026-10-17), continuing from the steps already done (0.0–0.6). A separate fresh `SettleIn` repo was started and then dropped | Saves the 1–2 hours of redoing setup; one place for all docs | Fresh repo with all code written during the event | ⚠️ The frontend shell and backend skeleton were written before the event. If the organisers say only event-time code counts, tell them which commits are pre-event (dated 16 Oct) or rebuild those parts |
| A-7 | Backend uses the Supabase secret key; RLS on with no policies | Only our backend can touch data | Publishable key + RLS policies | None |

### From the pitch-deck audit (decided 2026-10-17 by Nanditha)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-1 | **Updated by D-19.** **Registration and login in the first phase**: register with **any email + SRN + password**, then log in with email + password. Senior/fresher comes from the **year in the SRN** (`UG26` = fresher, `UG25` or older = senior). Uses **Supabase Auth**, called only by our backend. | Real accounts make "one vote each, never your own" and private chats trustworthy, and login is the base every other feature builds on | Typed name only; SRN without password; login later | Restricting to `@pes.edu` emails stays a "Next" idea and is a one-line check. Details: D-17 |
| D-2 | One app, two views: the **Contribute** tab (Add tip, Help verify, My tips, buddy requests to accept) shows only for seniors | As in the deck (S8n) | Separate senior app | None |
| D-3 | **Onboarding is core**, right after first login: name, hostel/PG, home state, languages, branch, buddy opt-in | Buddy matching and the personalised plan need it | Optional onboarding (old step 4.1) | None |
| D-4 | One **vote per person per tip**, never on your own tip. Seniors vote **True / Not true / Outdated**; anyone can **Report**. 3 True → Verified. 3 of Not true / Outdated / Report → hidden until the team reviews it in Supabase | Keeps slide 14's rules with one simple table | Separate confirm and report tables | Moderator dashboard (Next) can read the same table |
| D-5 | **Editing resets the votes**: editing a tip (text, category or pin) deletes its True / Not true / Outdated votes, so seniors can vote again, but **keeps reports**; a **hidden** tip can't be edited. Voting again replaces your vote and refreshes its time. Newest True vote older than **90 days** → "May be outdated", AI skips it. Calculated in the `tip_status` view. *(Revised 2026-10-17 in the database review: replaces "only count votes after `edited_at`", which clashed with one vote per person)* | Keeps ST-8 and ST-10; reports can't be dodged by editing | Filtering votes by `edited_at`; storing a "verified" flag | None |
| D-6 | **No tip text rules for now**: no 200-character limit, no blocking of phone numbers, links or UPI IDs | Keeps the build simple; Report (D-4) handles bad tips | Pattern checks in the backend | ⚠️ Slide 14 says "No numbers, links or UPI IDs": reword it before the pitch (step 5.4). Can be added later in one backend function |
| D-7 | **Places live in Supabase** from the start (`places` table, `GET /places`); tips can link to a place. The 7-day plan stays in JSON | Tips and "Show on map" need to point at places | Places in JSON until a cuttable later step | None |
| D-8 | Buddy rules, all built: opt-in; **list** of languages; match score home state 3, each shared language 2, branch 1; ~~seniors max **3** accepted freshers~~ (removed by D-33); seniors **can't send the first** request; **Report & Block** (reported student leaves the pool); anti-ragging button opens the Emergency Card | As promised on slide 6 | Match on home state only | None |
| D-9 | Chat privacy is checked **in the backend** (only the two people in a conversation can read it). New messages appear by **asking every 3 seconds** (polling). Supabase Realtime stays optional | Follows A-2 (browser never talks to Supabase) | Realtime + RLS from the browser | ⚠️ Reword the slide 10 note (step 5.4) |
| D-12 | Map: the deck's **8 categories** (Food & mess, Print & xerox, ATM & bank, Health, Daily needs, Laundry, Metro & bus, Safety); metro stations and bus stops added by hand as places; **Directions** = Google Maps link | Matches slide 7 | Live OpenStreetMap transit query | None |
| D-13 | Each plan task is marked `all`, `hostel` or `pg`; the plan shows tasks matching the student's onboarding answer | Simple version of "personalised" (S9) | No personalisation | None |
| D-14 | **Data amounts stay as in TEAM_TASKS**: ~20 tips, ~15 places (spread over the 8 categories), 3–4 plan tasks per day. Sheet columns get small updates (SRN, languages, `for`, 8 categories) | Realistic for the time we have | Deck's 50 tips / 40 places / 25 tasks | ⚠️ Reword the slide 11 note (step 5.4) |
| D-15 | Demo shows **three** seniors confirming a tip (3 demo senior accounts, quick log out / log in), not two | The rule needs 3 confirmations | Changing the rule | ⚠️ Fix slide 11 note wording (step 5.4) |
| D-16 | **Owners stay as in PLAN.md** | Team lead's decision | Slide 2 notes' split | New steps get a proposed owner, changeable any time |
| D-10 | Ask SettleIn uses **all 8 parts** described below: emergency check, keyword-to-category matching, "no tip yet" without calling AI, top 6 tips, strict Gemini instruction, sources shown, "Show on map", no-AI fallback (decided 2026-10-17) | Keeps every AI promise in the deck; the fallback and "no tip yet" make the demo safe if Gemini fails | Gemini-only answer | "Show on map" (part 7) is the first to cut if short of time |
| D-11 | Emergency Card extras, all built: nearest hospital, 3 personal contacts in the browser, 4 what-to-do cards, **Share my location** (one-time location → WhatsApp link, never sent to our server) (decided 2026-10-17) | Matches slide 8; frontend-only, no new library | Leaving extras out | Live location SOS stays "Later" |
| D-18 | **Ideathon prototype in Figma**: an interactive Figma prototype with 18 screens (fresher and senior views, Emergency Card), click-through in Present mode. The React app keeps being built step by step from PLAN.md. *(Database: the final design for step 0.7 is [DATABASE.md](DATABASE.md), which merges the IDEATHON.md section 9 design with the database review; IDEATHON.md section 9 now summarises it.)* (decided 2026-10-17) | Judges can click through every feature and both views now, before the code is finished; same colours and fonts as the React app | React app with sample data first | Figma file is reference for Anushka's final screen designs; edits by hand (Starter plan limits Claude's Figma calls) |
| D-19 | **PES email login with a 6-digit code** (updates D-1 and D-17): the student types their **SRN + password**; the email is always `<SRN>@stu.pes.edu`, filled in automatically. Supabase emails a **6-digit code**, and the account only works after the code is entered. Password: at least 8 characters with a letter and a number. Details below (decided 2026-10-17) | Proves the student really owns that SRN's college inbox, so nobody can sign up as someone else or pretend to be a senior | Format check only (anyone could type another person's SRN); confirmation link (clunkier on phones) | Needs a free email sender set up once (step 0.9). College-email-only login moves from "Next" into the MVP. Forgot password becomes easy to add later (same email setup) |
| D-20 | **Official PES FAQs as a second, labelled source for Ask SettleIn**: new table `official_faqs` (collected by our team from official PES pages, each with its link and the date we checked it). `/ask` searches verified tips **and** FAQs; answers label each source **📘 Official PES FAQ** or **💬 Senior tip**; if they disagree, the FAQ wins. FAQs are **not** turned into tips. Details below (decided 2026-10-17) | College-rule questions (ID card, attendance, fees, portal) get official answers; matches ST-12 ("college rules come only from official sources") | AI drafting tips from FAQs (breaks "written by a named senior", slide 14); sending the whole FAQ to Gemini every time; training Gemini | ⚠️ Deck wording "answers only from verified senior tips" → "…and official PES FAQs" (step 5.4) |
| D-21 | **Exact location for tips**: in Add tip, a senior sets "Where is this?" in one of 3 ways: **pick an existing place**, **tap the map to drop a pin and drag it**, or **use my current location**. Only within **2 km of campus**. A new place needs a name and category, is saved in `places` with `added_by`, and shows on the Student Map **only after its tip is Verified**; reviewers see the pin in Help verify. Details below (decided 2026-10-17) | Tips point to the real door, not "somewhere near Gate 2"; wrong pins are caught by the same 3-senior check | Existing places only (seniors can't add new spots); drop a pin only | "Seniors add map pins" (MP-6) moves from "Next" into the MVP. Moderator moving pins stays "Next" |
| D-17 | Login details, as in the table below: all pages except the Emergency Card need login; ~~no confirmation email~~ **(replaced by D-19: 6-digit email code)**; no "forgot password" in the MVP; stay logged in until logout; SRN in PES format and unique; passwords only in Supabase Auth (decided 2026-10-17) | Simple and safe | Password reset by email | Forgot password is easy to add later with the D-19 email setup |

### From the database design review (approved 2026-10-17 by Nanditha)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-22 | **Students have their own id plus a `user_id` link to the login account.** Seniors from the Google Sheet are seeded as students without a login. When one of them registers with the same SRN and **verifies the 6-digit code** (D-19), the account attaches to their existing row and keeps their tips | Seeded tips get real authors without creating ~20 login accounts by hand; the code proves it's really them | `students.id` = login id (every seeded author would need an account first) | None |
| D-23 | **11 fixed tip categories**: `Food, Print, SIM, Money, Transport, Hostel, Health, Shopping, College, Laundry, Other`. Map places keep their own 8 categories | Tips about SIM, money, hostel or college rules don't fit a map category; Ask SettleIn's keyword list must always match | Same 8 categories as places | Adding a category = one line in the schema and the keyword list |
| D-24 | Buddy match scores and Ask SettleIn matching (tips + FAQs) are calculated **in the backend, in Python** | Small data; Python is easier to read and explain than complex SQL | SQL functions | Can move into SQL later if data grows |
| D-25 | 7-day checkbox progress is saved **in the browser** (`localStorage`) | Simple and works offline | Saving it per account | New `plan_progress` table later, nothing else changes |

### Final sprint (decided 2026-10-17 evening by Nanditha: 3 hours to build)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-26 | **Login and database follow the Project Explanation PDF** (replaces the Supabase Auth parts of D-1, D-17, D-19 and D-22): our **FastAPI backend** handles sign-up itself. SRN checked with `^PES[12](UG|PG)\d{2}[A-Z]{2}\d{3}$`; email always `<SRN>@stu.pes.edu`; password stored only as a **bcrypt hash**; **6-digit code** (10-min expiry, 5 tries, resend after 60 s) delivered to the student's **PES Outlook inbox**, sent by SMTP from a **separate team mailbox** (Outlook.com through smtp.office365.com:587, or Gmail with an app password); **no PES password is ever asked for or stored** (students create a new SettleIn password; the backend refuses a PES sender account) — or, with no SMTP set, **printed in the backend console (demo mode)**; after the code, the backend issues a **JWT** (30 days) sent as `Authorization: Bearer`. Tables via **SQLAlchemy**: a local **SQLite** file by default, **Supabase PostgreSQL** when `DATABASE_URL` is set. Role, year and branch come only from the SRN and can't be edited. Demo accounts are pre-verified | Fewer moving parts than Supabase Auth + custom SMTP (step 0.9 never has to work at the event); runs with no internet; the code check is still real; matches the explanation document judges will read | Supabase Auth (D-19 as written): needs SMTP configured in Supabase and the dashboard reachable during the demo | `DATABASE.md` (Supabase tables with `user_id`) is replaced by the SQLAlchemy tables in `Backend/app/db.py`. Moving to Supabase = setting `DATABASE_URL`, no code change |
| D-27 | **Sprint scope**: build steps S0–S7 in [PLAN.md](PLAN.md). Changes to earlier decisions: tips and chat **block phone numbers, links and UPI IDs** (reverses D-6, as the PDF and slide 14 say); 7-day ticks saved **per account** in `plan_progress` (reverses D-25); map uses 5 filters (Food, Print, Health, Metro, Bus) instead of 8 (D-12); tip location = **pick an existing place** only (D-21 pin/current-location options on the cut list); **official PES FAQs** (D-20) on the cut list; Ask SettleIn uses keyword retrieval + Gemini, no embeddings | Only 3 hours; every promise that judges will test still works | Building everything in the old 24-hour plan | Cut items can be added later without changing tables already built |
| D-28 | **Frontend look = the prototype's landing page** (`docs/prototype/landing-page.png`): navy `#151e2c`, amber `#f4a73b`, cream `#f7f2ea`, red Emergency banner; **Fraunces** headings, DM Sans text. The landing page opens first; every feature screen follows the Figma prototype ([PROTOTYPE.md](PROTOTYPE.md)) | One consistent design that matches what judges saw in the ideathon | Keeping the old sage-green dashboard | New pages reuse the same colours; no CSS framework added (A-1 stands) |

### Full build (decided 2026-10-18)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-29 | **Database = the team's `docs/database` design**, adapted to our backend login: same tables and rules (places, plan_tasks, tips with `status`/`last_verified`/`source`, votes, reports, buddy_requests fresher→senior, messages, unanswered_questions, sample_questions), defined in `Backend/app/db.py`. The SQL triggers (3 votes → verified, 3 bad votes or reports → hidden, edit resets votes, buddy rules) are done in Python so they also work on SQLite. `profiles` is our `users` table. Supabase: `Backend/db/supabase_schema.sql`, RLS on with no policies. Data from `docs/database/data/*.csv`; team tips start unverified (as `02_after_import.sql`) | Team lead asked to use this database; keeps D-26 login | Running `01_setup.sql` as-is (needs Supabase Auth + JWT RLS, which our backend login doesn't use) | Moving to Supabase = `DATABASE_URL`; the CSVs stay the single source of seed data |
| D-30 | **Mystery feature: PES faculty.** Staff sign up with their official email = name without spaces + `@pes.edu` (e.g. `anitharao@pes.edu`), prove it with the same 6-digit code, create a new SettleIn password. Role `faculty`: post **class tips** (subject, type: Textbooks/Notebooks/Assignments/Attendance/Exams/Labs/Classroom/Other, up to 300 characters), delete their own, see unanswered questions. Class tips are live immediately (no senior votes: the staff email is the proof), shown to everyone under **Class Tips**, and Ask SettleIn cites them as "PES faculty". Faculty don't take part in Hometown Buddy or vote on senior tips | Hackathon's mystery requirement; academic advice should come from the teacher, not peers | Treating faculty tips as senior tips needing 3 votes | Same safety filter (no phone/link/UPI); a moderator dashboard (Next) can review class tips too |

### Code login (decided 2026-10-18)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-31 | **Log in with a 6-digit code**: the main login is "Email me a code" for `<SRN>@stu.pes.edu` and `name@pes.edu`; `/api/auth/verify` now **always** checks the code (it used to skip the check for verified accounts — a security hole, fixed). Codes are sent **from a team Outlook.com mailbox using Microsoft sign-in (OAuth2 XOAUTH2)**, never a PES account; set up once with `python -m app.outlook_setup`. Password login stays as a backup and for demo accounts. New PES emails open the matching sign-up page pre-filled | Team lead's request; nothing to forget or leak; each login re-proves PES inbox ownership; Microsoft has switched off plain-password SMTP for Outlook.com | Password-only login; sending from a PES account (team rule D-26 / no PES passwords); Gmail (kept as fallback) | Needs an Azure app registration (free) for real emails; demo mode prints codes until then |

### Day scholars and faculty access (decided 2026-11-09)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-35 | **Day scholars + faculty limits.** (1) Students choose where they stay: **Hostel / PG / Day scholar** (lives at home or with family); day scholars can add an optional **area they travel from** (`users.commute_area`, only the area name is shown). Their First 7 Days plan shows "all" + 4 **day-scholar tasks** (sample content, `seed.py` `DAY_SCHOLAR_TASKS`, added to any database that lacks them) instead of hostel/PG tasks; Hometown Buddy adds a Day scholar filter and "Also travels from …" matches. (2) **"My details"** page (click your name): students edit name, stay, area, home state, languages, buddy opt-in; faculty edit name, department, subjects; SRN/email/role never change. (3) **Faculty on the landing page**: a "For PES faculty" section with example class tips, sign-up and log-in buttons, and a "For faculty" link in the top menu. (4) **Senior Tips are students-only**, checked by the server: faculty get 403 on the tips list, ratings and reports; their map pins have no senior tips; Ask SettleIn answers faculty only from class tips; faculty see only academic unanswered questions | Many freshers aren't in a hostel or PG; senior tips are peer advice for students; faculty need an obvious way in | A "Day scholar" option without plan changes; hiding Senior Tips only in the menu | The team should review the sample day-scholar tasks |

### Batchmates, filters and hometown rooms (decided 2026-11-09)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-34 | **Hometown Buddy for batchmates**: three tabs for freshers: **🎓 Seniors** (mentors, as before), **🤝 Freshers like you** (a fresher can say hi to another fresher; the receiver accepts; then the same private chat) and **🏠 <State> room** (one group chat per home state, for freshers and seniors from that state). **Filters** (state, starts on your own; language; branch; hostel/PG) run in the browser. Database: `buddy_requests.kind` (`mentor`/`peer`; `fresher_id` = who said hi, `senior_id` = who received it) added automatically to existing databases, new tables `rooms`, `room_messages`, `room_message_reports` (RLS on). Safety: opt-in only; only first name, role, branch, state, languages shown; accept before chatting; no phone/links/UPI; 3 reports hide a room message; max 20 room messages per 5 min; max 20 unanswered "hi"s per day | Team lead: freshers mostly need people from their own batch and hometown; the app should grow | Filters only (no fresher chat); open group rooms for everyone | Room moderation is by reports only; a moderator view (Next) could review reported messages |

### Buddy limit removed (decided 2026-11-09)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-33 | **No limit on freshers per senior** (replaces "max 3" in D-8): a senior can accept any number of buddy requests; they still accept or decline each one, and every other buddy rule stays (opt-in, freshers say hi first, in-app chat only, no numbers/links/UPI, report & block). Fresher cards show "Guiding N freshers" instead of "Has 3 freshers" | Team lead: the app should grow, not restrict | Keeping the cap of 3 | ⚠️ Pitch deck slide 6 and the old design docs (IDEATHON, DATABASE.md, `docs/database/01_setup.sql` trigger) still say "max 3": update the slide before presenting |

### Tip ratings (decided 2026-11-09)
| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| D-32 | **👍 / 👎 ratings on Senior Tips**: anyone logged in (fresher, senior, faculty) can rate a **verified** tip helpful (+1) or not helpful (-1), once (same button again = undo, other button = switch), never their own. New table `tip_reactions` (tip_id, user_id) primary key. Each card shows **Score** (👍 minus 👎); the list sorts **Top rated** (default) or **Newest**. Ratings only rank tips: they **don't** verify or hide anything (3-senior votes and 3 reports still do that). `POST /api/tips/{id}/react` | Team lead's request; shows freshers which tips helped most | Using the senior verification votes as ratings (mixes "is it true?" with "was it useful?") | Ask SettleIn could later prefer higher-rated tips |

---

## Details of D-10, D-11 and D-17

> ⚠️ Where these details say **Supabase Auth** (where passwords live, who sends the email, password settings), **D-26 replaces them**: our FastAPI backend stores bcrypt hashes in `users`, sends codes itself by SMTP (team Gmail app password) or prints them in demo mode, and issues JWT tokens. The rules themselves (SRN + password, `<SRN>@stu.pes.edu`, 6-digit code, 10-minute expiry, 8+ characters with a letter and a number) are unchanged.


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
| Confirmation email after registering? | ~~No~~ **Replaced by D-19:** a 6-digit code is emailed to the PES address; the account works once it is entered | Supabase's free email sending allows only a few emails per hour; a demo must not depend on email |
| Forgot password? | **Not in the MVP** | Needs email sending (above). The team can reset a password in the Supabase dashboard |
| How long do you stay logged in? | Until you **log out**; the app renews the session in the background | Supabase sessions expire after 1 hour; a demo must not log people out halfway |
| SRN check | Must match the PES format (e.g. `PES1UG25CS123`) and be **unique**: one account per SRN. **D-19:** the email must be `<SRN>@stu.pes.edu` | Senior status comes from it, so it must be readable and not shared |
| Where are passwords stored? | **Only in Supabase Auth**, which stores them securely hashed. Our tables never contain passwords | Never build our own password storage |

---

## Details of D-19, D-20 and D-21

### D-19 PES email login: how it works
| Question | Decided | Why |
|----------|---------|-----|
| What does the student type? | **SRN + password.** The email `<SRN>@stu.pes.edu` (e.g. `PES1UG26AM002@stu.pes.edu`) is filled in automatically and can't be edited | Email and SRN can never disagree; fewer typing mistakes |
| SRN format | `PES` + campus `1`/`2` + `UG` + 2-digit year + 2-letter branch + 3-digit number, e.g. `PES1UG26CS001`. Turned to capitals before checking. One account per SRN | The year decides fresher/senior; the number makes it unique |
| Fresher or senior? | Year `26` = fresher, `25` or lower = senior. The fresher year is **one setting in the backend code**, changed once a year | Next year's freshers (UG27) need no code change |
| Proving the email | Supabase emails a **6-digit code**. It expires after **10 minutes**; "Resend code" works after 60 seconds. Our `students` row is created (or a seeded row is linked, D-22) **only after** the right code is entered | Only the owner of that college inbox can finish registering |
| Who sends the email? | Supabase "custom SMTP" with a **team Gmail account + Google app password** (free, about 500 emails a day). Supabase's built-in sender only reaches our own team's addresses, a couple per hour | Real students must receive codes reliably |
| Password rules | At least **8 characters, with at least one letter and one number**. Set in Supabase Auth settings and also checked by our backend so the message is clear. Supabase slows down repeated wrong attempts | Stronger than "any password"; still easy to type on a phone |
| Logging in | SRN **or** PES email + password. If the code was never entered: "Enter the code we sent" + Resend | Students remember their SRN better than a long email |
| Demo safety | Demo accounts (1 fresher, 3 seniors) are created in the Supabase dashboard as **already confirmed**, so the live demo never waits for an email. Senior demo accounts use SRNs of real seniors who agreed | A slow college mail server must not break the demo |
| Forgot password | Still **not in the MVP**, but now cheap to add later: same email setup, one more page | Keeps the 24-hour scope |

**Risk:** college email may arrive late or land in spam. Step 0.9 tests it with a team member's `@stu.pes.edu` inbox before the event.

### D-20 Official PES FAQs: how they reach Gemini
**Gemini is not trained on the FAQs.** Like tips, they sit in our database. For each question, the backend picks the few FAQs that match and sends **only those** to Gemini with the question. This is the same RAG method, with one more source.

**Table `official_faqs`** (one row per question and answer):
| Column | Meaning |
|--------|---------|
| `question`, `answer` | Copied from the official PES page, shortened only if needed |
| `topic` | e.g. ID card, Attendance, Fees, Portal, Hostel rules, Library, Transport |
| `keywords` | Extra words to match (e.g. *id, identity card, lost id*) |
| `source_url` | The official PES page it came from (required) |
| `checked_on` | The date our team last checked it (required) |

**Where FAQs come from:** our team collects about 20–30 from official PES University pages (website FAQ, student handbook, admission pages) into a new "FAQs" tab in the shared sheet, with the link for each. They're imported like the tips. Students can't add or edit FAQs.

**What changes in Ask SettleIn (D-10):**
| Part | Change |
|------|--------|
| 2. Find matches | Search verified tips **and** FAQs (category/topic + keywords + words in the text) |
| 3. No match | "No senior tip or official answer on this yet" (Gemini still not called) |
| 4. Best 6 | Tips and FAQs together; for college-rule questions, FAQs come first |
| 5. Gemini instruction | "Answer only using these tips and official FAQs. Say which is which. If they disagree, follow the official FAQ." |
| 6. Sources | Each source labelled **📘 Official PES FAQ** (with link and date checked) or **💬 Senior tip** (with senior and votes) |
| 8. Fallback | Lists the matching FAQs and tips if Gemini fails |

FAQs are never voted on and never shown as tips. If an FAQ was checked more than a year ago, the team re-checks it.

### D-21 Exact location for tips: how a senior sets it
**Step by step (Contribute → Add tip):**
1. Choose a **category** and write the tip.
2. Under **Where is this?**, choose one of three:
   - **Pick a place:** a search list of places already on the map, nearest first. Best when the place already exists.
   - **Drop a pin:** tap the map where the place is; a pin appears. **Drag it** onto the exact building or gate, zooming in for street-level detail.
   - **📍 Use my current location:** when standing at the place. The phone finds you **once**, puts the pin there, and you drag it if needed. If the phone's accuracy is poor (more than 50 m), the app asks you to adjust the pin.
3. For a new spot, give it a **name** (e.g. "Xerox shop near Gate 2") and a **map category**.
4. The app shows the **walking time** from campus, worked out from the distance.
5. **Post tip.** It starts as Unverified as usual.

**Rules that keep pins correct:**
- Pins must be **within 2 km of campus**; the map won't allow a pin further away, and the backend checks again.
- If a place of the same category is already **within 30 m**, the app asks "Is it this one?" to avoid duplicates.
- New pins are **not shown on the Student Map until the tip is Verified**. In **Help verify**, seniors see a small map with the pin. **True** means "the tip and the location are right"; a wrong pin gets **Not true**.
- Moving the pin later counts as an **edit**, so the votes reset (D-5).
- The phone's location is used only to place the pin; only the final pin is saved, never the senior's own location.

**Database changes:** `places` gets `added_by` (the senior; empty for places our team added). A view `map_places` shows team places plus senior places whose tip is Verified. `POST /tips` accepts either an existing `place_id` or a new place (name, category, lat, lng). No new library: react-leaflet already supports tapping and dragging pins.
