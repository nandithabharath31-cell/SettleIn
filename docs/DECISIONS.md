# SettleIn Design Decisions

One entry per decision: what we chose, why, what we rejected, and what it means for later.
If a judge or teammate asks "why didn't you…?", the answer should be here.
Requirements these refer to (ST-7, BD-2…) are in [REQUIREMENTS.md](REQUIREMENTS.md).

---

## Decided

| # | Decision | Why | Rejected | Later impact |
|---|----------|-----|----------|--------------|
| A-1 | Plain CSS, no Tailwind/shadcn | Saves setup time; the existing UI is already plain CSS | Tailwind + shadcn (on slide 10) | None |
| A-2 | Frontend talks **only** to FastAPI, never to Supabase or Gemini | Keeps the Supabase secret key and Gemini key off the browser | Calling Supabase from React | Privacy rules are checked in the backend (see D-9) |
| A-3 | Emergency Card data lives in the frontend (`emergency.json`) | Must work offline and without login (EM-1, ID-6) | Storing it in Supabase | None |
| A-4 | Page switching with `useState`, no router | Simplest for a demo | `react-router-dom` (installed, unused) | Can add later without touching pages |
| A-5 | Repo `SettleIn_0.1`, private | Hackathon rules on pre-event code unknown | Public repo now | Make public at submission, or new repo at event |
| A-6 | No college-email login in the MVP | Deck roadmap puts it in "Next" (ID-5) | Email/Google login now | Must be **additive** later (see D-1) |
| A-7 | Supabase secret key used by backend; RLS on with no policies | Only our backend can touch data | Publishable key + RLS policies | None |

---

## Open (decide before step 0.7 is finished)

Each has a recommendation (**Rec**). Once decided, move it to "Decided" above.

### D-1 How do people identify themselves? (ID-1, ST-1, ST-7)
- **Options:** (a) type a name, as in the first schema draft; (b) **SRN sign-in**: enter SRN + name once, remembered in the browser, no password; (c) real email login now.
- **Rec: (b).** It's what the deck notes describe ("logging in with a senior SRN"). The year in the SRN decides senior/fresher (our batch `UG26` = fresher, `UG25` and older = senior). It makes "one vote each, never your own" enforceable. Not proof of identity, but honest for a demo.
- **Later:** college-email login adds one column (`students.user_id`); no table redesign. Option (a) would need a redesign.

### D-2 Fresher and senior views (ID-2)
- **Rec:** One app. The **Contribute** tab (Add tip, Help verify, My tips, buddy requests to accept) shows only when the signed-in SRN is a senior.

### D-3 Onboarding (ID-3)
- **Problem:** PLAN.md has it as optional step 4.1, but buddy matching (home state, language, branch) and personalisation need it.
- **Rec:** Make it core: one short "Tell us about you" form right after SRN sign-in: name, hostel/PG, home state, languages, branch. Saved in the `students` table.

### D-4 Tip votes and reports (ST-6, ST-7, ST-9)
- **Rec:** One `tip_votes` table, **one vote per person per tip**, never on your own tip:
  - Seniors choose **True / Not true / Outdated**; anyone (freshers too) can **Report**.
  - 3 **True** votes → Verified.
  - 3 of **Not true / Outdated / Report** → tip hidden until the team reviews it in Supabase.

### D-5 Editing and freshness (ST-8, ST-10, AI-1)
- **Rec:** Tips get an `edited_at` time. Only votes made **after** the last edit count (so editing resets votes). If the newest True vote is older than 90 days → "May be outdated", and the AI skips it. All calculated in a database view, nothing to keep in sync.

### D-6 Tip text rules (ST-3, ST-4)
- **Rec:** Max 200 characters (checked by the database and the form). The backend rejects tips containing phone numbers, links or UPI IDs using simple patterns. "Naming individuals" can't be detected reliably, so it's handled by Report.

### D-7 Tips linked to map places (ST-3, AI-5)
- **Problem:** Tips can point to a place, and the AI's "Show on map" needs that link, but PLAN.md keeps places in a JSON file until step 2.6 (which is cuttable).
- **Rec:** Put `places` in Supabase from the start (table in `schema.sql` now; Student Map reads `GET /places`). The 7-day plan tasks can stay in JSON.

### D-8 Hometown Buddy rules (BD-1 to BD-8)
- **Rec:** Build them all; they're mostly simple data rules:
  - opt-in flag on the student
  - a **list** of languages
  - match score 3/2/1
  - seniors capped at 3 accepted freshers
  - seniors can't send the first request to a fresher
  - Report & Block: a reported student leaves the buddy pool
  - an anti-ragging button that opens the Emergency Card

### D-9 Chat: privacy and live updates (BD-9, BD-10)
- **Problem:** The deck notes mention Supabase Realtime and row-level security, but in our architecture (A-2) the browser never talks to Supabase.
- **Rec:** The backend checks that you're one of the two people in a conversation before returning messages. The chat page asks for new messages every 3 seconds ("polling"). Realtime stays optional (3.3). Update the slide 10 note wording before the pitch.

### D-10 Ask SettleIn details (AI-2 to AI-7)
- **Rec:** Build all of them into steps 2.4/2.5:
  - keyword-to-category list, top 6 tips to Gemini
  - the answer lists the tips it used
  - "Show on map" chip when a tip has a place
  - emergency words → show the Emergency Card
  - if Gemini fails → list the matching tips

### D-11 Emergency Card extras (EM-3, EM-5, EM-6, EM-7)
- **Rec:** Build all of them, all frontend-only and quick:
  - nearest hospital
  - 3 personal contacts saved in the browser
  - Share my location (gets the location once and opens a WhatsApp link)
  - 4 what-to-do cards

### D-12 Map scope (MP-1, MP-2, MP-3, MP-5)
- **Rec:**
  - Use the deck's 8 categories.
  - Aim for 40 places; 15 minimum.
  - Add metro stations and bus stops by hand as places in "Metro & bus" (no live OpenStreetMap query).
  - Directions = a Google Maps link.

### D-13 Personalised plan (ID-4, PL-4)
- **Rec:** Each plan task is marked `all`, `hostel` or `pg`; the page shows tasks for the student's choice from onboarding. Simple and true to "personalised".

### D-14 Data amounts (ST-13, PL-1, MP-1)
- **Problem:** TEAM_TASKS asks for 20 tips, 15 places, 3–4 tasks/day; the deck says ~50 tips, ~40 places, 25 tasks.
- **Rec:** Update TEAM_TASKS to the deck's numbers as the aim, with our current numbers as the minimum, and add an **SRN** column to the Tips and Buddies tabs.

### D-15 Demo script (DM-1)
- **Problem:** The slide 11 notes say "a senior posts a tip, two more seniors confirm it", but the rule needs **3** confirmations from *other* seniors.
- **Rec:** Demo with three confirmations (fast "switch SRN" button for the demo), or have the tip start with one existing confirmation from the seed data. Fix the note wording.

### D-16 Owners
- **Problem:** PLAN.md owners differ from the work split in the slide 2 notes (e.g. Avani: login and senior check; Chag: emergency numbers and map; Anushka: Emergency Card, Contribute tab, Buddy screens).
- **Rec:** Use the slide 2 split in PLAN.md, since that's what the team agreed and pitched.
