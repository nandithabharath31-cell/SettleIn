# Team MOSAIC: Tasks Before the Hackathon

> ## 🚀 Now: the 3-hour build sprint (2026-10-17 evening)
> The data-collection tasks below are finished or replaced by sample data. The build plan is [PLAN.md](PLAN.md) (steps S0–S7). Every screen follows [PROTOTYPE.md](PROTOTYPE.md).
>
> | Who | Sprint job |
> |-----|-----------|
> | **Nanditha** (team lead, backend, project design) | Backend: database, login, tips, buddy and rooms APIs, Supabase; project design; demo and docs |
> | **Chag Dhaarmi** (maps & data, project design) | Student Map; project design; check the sample places' locations and the Emergency Card numbers |
> | **Anushka** (backend) | Backend with Nanditha; **set up real email codes** (team Gmail + app password → `Backend/.env`, test with `python -m app.test_email <PES email>`; steps in `appdocs/S1-S2-login.md`) |
> | **Avani** (frontend) | Frontend pages and phone-size check against the prototype |
> | **Samaira** (AI, database) | Ask SettleIn (Gemini key in `Backend/.env` as `GEMINI_API_KEY`); database (Supabase tables and data) |
>
> **Try the app:** demo logins Priya `PES1UG26CS999` / `demo1234` (fresher) and Anjali `PES1UG24CS101` / `senior1234` (senior). Running it: see the main [README](../README.md).


Hi team! 👋 None of these tasks need coding. They just need a phone or laptop and a little time.
What you collect tonight is what makes our demo feel **real** instead of fake. Real senior tips and real places are what make us better than ChatGPT or Google Maps.

**Please finish by: ______ (tonight)**
**Questions? Message Nanditha.**

> 🔄 **Updated 17 Oct.** If you already started your tab, please add these columns:
> - **Tips:** new column `senior_srn`; `category` must be one of the 11 names listed in Avani's task
> - **Buddies:** new column `srn`, and `language` is now `languages` (you can list more than one); `type` and `year` removed (the app reads them from the SRN)
> - **Places:** use the **8 categories** listed in Chag's task; `walk_time` is now `walk_minutes` (just the number, e.g. `5`)
> - **Plan:** new column `for` (`all`, `hostel` or `pg`)
> - **Emergency:** new row for the nearest hospital
>
> - **FAQs:** new tab for official PES FAQs (Samaira, Task 4)
>
> Why: the app now has real accounts (SRN + password, verified through the `<SRN>@stu.pes.edu` email), a senior is recognised from the year in their SRN, and Ask SettleIn also answers from official PES FAQs.

---

## Quick summary

| Who | Main task | Time needed |
|-----|-----------|-------------|
| **Everyone** | GitHub account + shared sheet access | 10 min |
| **Avani** | Supabase account + collect 20 senior tips | 1 hour |
| **Samaira** | Gemini API key + fresher questions + buddy profiles + official PES FAQs | 1 h 45 min |
| **Chag** | 15 places near campus with map locations | 1 hour |
| **Anushka** | 7-day plan content (Day 1 to Day 7) | 45 min |
| **Nanditha** | Emergency numbers + check hackathon rules + create shared sheet | 45 min |

---

## Where to put everything: our shared Google Sheet

Nanditha will create one Google Sheet called **"SettleIn Data"** and share the link in our group.
It has one tab for each task: **Places, Tips, Plan, Buddies, Emergency, Questions**.

✅ Fill in **your own tab**, using the exact column names given below.
❌ Don't change the column names (we turn this sheet into app data later, and the names must match).

---

## Task for EVERYONE: create a GitHub account (10 min)

GitHub is where our team's code is stored online, like Google Drive for code.

1. Go to **https://github.com**
2. Click **Sign up**
3. Enter your email, create a password, and choose a username (e.g. `avani-patil`)
4. Verify your email (check your inbox for a code)
5. Choose the **Free** plan if asked
6. **Send your GitHub username to Nanditha**

---

## Avani

### Task 1: Create a Supabase account (10 min)

> ✅ **Done (16 Oct):** the Supabase project `settlein` has been created (see `docs/appdocs/0.6-supabase-project.md`). Steps kept here for reference.

Supabase is the online database where our app will store senior tips, buddies and chat messages.

1. First create your GitHub account (see above)
2. Go to **https://supabase.com**
3. Click **Start your project** (top right)
4. Click **Continue with GitHub** → click **Authorize**
5. If it asks you to create an **organization**:
   - Name: `Team MOSAIC`
   - Type: `Educational` (or `Personal`)
   - Plan: **Free** (₹0)
   - Click **Create organization**
6. **STOP here.** Don't create a project yet. We'll do it together at the hackathon so we can document every step.
7. Tell Nanditha "Supabase account done ✅"

### Task 2: Collect 20 senior tips (45 min)

These are the heart of our app. Our AI only answers from these tips.

**How:** Message 3–5 seniors (2nd/3rd/4th year), or ask in college groups:
> "Hi! We're building an app for freshers at a hackathon. Could you share 3–4 tips you wish you knew in your first week? (food, printing, SIM, metro, hostel, anything)"

**Topics to cover (try to get at least 1 of each):** cheap food/mess · printing/xerox · SIM card · UPI/bank · metro/bus · hostel problems (water, Wi-Fi) · pharmacy/doctor · stationery · college portal/ID card · laundry

**`category` must be exactly one of these 11 names** (the AI uses them to find tips): `Food`, `Print`, `SIM`, `Money`, `Transport`, `Hostel`, `Health`, `Shopping`, `College`, `Laundry`, `Other`

**Fill in the "Tips" tab:**

| title | tip | category | senior_name | senior_srn | senior_year | branch |
|-------|-----|----------|-------------|------------|-------------|--------|
| Cheapest printing | Xerox shop near Gate 2, ₹1/page, open till 9 PM. WhatsApp your file to them first so it's ready when you reach. | Print | Anjali | PES1UG24CS101 | 3 | CSE |

**About `senior_srn`:** the app decides who is a senior from the year in the SRN (`UG24` = joined 2024). Ask the senior if you may use their SRN. If not, make up a **realistic demo SRN** with the right year (e.g. `PES1UG24CS9xx`), and note "demo" next to it.

**Rules (these come from our pitch):**
- ❌ No phone numbers, links or UPI IDs inside tips
- ✅ Ask the senior if their first name can be shown
- ✅ Prices and timings should be as accurate as possible

---

## Samaira

### Task 1: Get a Gemini API key (15 min)

This is the "password" our app uses to talk to Google's AI (Gemini), which powers **Ask SettleIn**.

1. Go to **https://aistudio.google.com**
2. Sign in with your Google account
3. Accept the terms if asked
4. Click **Get API key** (left side or top)
5. Click **Create API key** → choose to create it in a new project if asked
6. A long code appears (starts with `AIza...`). Click **Copy**
7. Paste it into a private note on your phone
8. **Send it to Nanditha in a PRIVATE message only**

⚠️ **NEVER** post the key in the group chat, in the Google Sheet or anywhere public. Anyone with it can use our account.

### Task 2: Questions freshers ask (20 min)

We'll use these to test our AI and in the live demo.

Write **15 real questions** a fresher might ask in the **"Questions"** tab:

| question | category |
|----------|----------|
| Where can I print near campus? | Print |
| Which metro station is closest to college? | Transport |
| My hostel has no water, who do I tell? | Hostel |

Tip: think about your own first week, and ask your friends!

### Task 3: Buddy profiles (20 min)

For the **Hometown Buddy** feature. Collect **8–10 profiles** (seniors + freshers from different home states).

⚠️ Ask each person's permission first, **or** make up realistic names. **Never** collect phone numbers.

**Fill in the "Buddies" tab:**

| name | srn | branch | home_state | languages | short_intro |
|------|-----|--------|------------|-----------|-------------|
| Anjali | PES1UG24CS101 | CSE | Kerala | Malayalam, English | Happy to help with hostel and food tips! |
| Rahul | PES1UG26EC045 | ECE | Kerala | Malayalam, Hindi | Just arrived, looking for friends from home |

- **srn:** senior or fresher is read from the year in the SRN (`UG26` = fresher, `UG25` or earlier = senior). Use realistic demo SRNs if people prefer not to share theirs.
- **languages:** list every language they speak, separated by commas. Matching gives points for each shared language.

Try to have at least **2 states with both a senior and a fresher** (e.g. Kerala, Andhra Pradesh, Bihar), so the demo shows matches. Matching also works across states if people share a language.

### Task 4: Official PES FAQs (45 min)

Ask SettleIn will also answer college-rule questions (ID card, attendance, fees, portal, hostel rules) from **official PES answers**, labelled "Official PES FAQ".

Collect **20–30 FAQs** from **official PES University pages only** (pes.edu FAQ pages, student handbook, admission pages). ❌ Not from WhatsApp, Quora or seniors: those go in Tips.

**Fill in the "FAQs" tab:**

| question | answer | topic | keywords | source_url | checked_on |
|----------|--------|-------|----------|------------|------------|
| What do I do if I lose my ID card? | (copy the official answer) | ID card | lost id, identity card, id card | (link to the page) | 2026-10-17 |

- **source_url** is required: no link, no FAQ.
- **keywords:** other words a fresher might type for the same thing, separated by commas.
- Keep the official wording; only shorten very long answers.

---

## Chag

### Task: 15 places near PES RR campus (1 hour)

These will appear as pins on our **Student Map**.

**What to collect:** about 15 places in total, at least 1–2 in each of these **8 categories** (use these exact names in the `category` column):
- 🍛 **Food & mess**: mess, cheap restaurants, juice shops
- 🖨️ **Print & xerox**: xerox and printing shops
- 🏧 **ATM & bank**: ATMs, bank branches
- 💊 **Health**: pharmacy, clinic, hospital
- 🛒 **Daily needs**: stationery, grocery, mobile/SIM shop
- 👕 **Laundry**: laundry and ironing
- 🚇 **Metro & bus**: nearest metro station(s), bus stops
- 🛡️ **Safety**: police station, campus security office

**How to get the location (latitude, longitude):**

*On a laptop:*
1. Open **https://maps.google.com**
2. Search for the place
3. **Right-click** exactly on the place's pin
4. The first line in the menu shows two numbers like `12.9345, 77.5352`
5. Click them (this copies them) and paste into the sheet

*On a phone:*
1. Open Google Maps
2. **Long-press** exactly on the place
3. A red pin drops and the numbers appear in the search bar at the top
4. Copy them into the sheet

**Fill in the "Places" tab:**

| name | category | latitude | longitude | timings | walk_minutes | senior_tip |
|------|----------|----------|-----------|---------|--------------|------------|
| Sri Sai Xerox | Print & xerox | 12.9345 | 77.5352 | 8 AM – 9 PM | 5 | Colour print ₹10, ask for student rate |

`walk_minutes`: walking time from the campus main gate, as a plain number of minutes.

(Example numbers only. Use the real ones!)

✅ Put latitude and longitude in **separate columns**
✅ Also add the **campus main gate** location as the first row (category: `Campus`). The map will centre on it.

---

## Anushka

### Task: Write the First 7 Days plan (45 min)

This becomes the day-by-day checklist for a fresher. Think: *"What should a fresher do on each of their first 7 days?"*

**Aim for 3–4 tasks per day.** Example themes:
- Day 1: Arrive & settle (save emergency numbers, SIM, UPI, find mess)
- Day 2: Campus basics (ID card, find classrooms, college portal login)
- Day 3: Food & essentials (stationery, pharmacy, laundry)
- Day 4: Getting around (metro card, bus routes)
- Day 5: Academics (library, timetable, meet faculty advisor)
- Day 6: Explore (clubs, nearby places)
- Day 7: Belong (meet a senior buddy, join a club)

**Fill in the "Plan" tab:**

| day | day_title | task | where_to_go | what_to_carry | senior_tip | for |
|-----|-----------|------|-------------|---------------|------------|-----|
| 1 | Arrive & settle | Get a SIM card | Mobile shop near Gate 1 | Aadhaar + 1 photo | Jio works best inside hostel | all |
| 1 | Arrive & settle | Find your mess | Hostel block A | Mess card | Lunch is best before 12:30, it gets crowded after | hostel |
| 1 | Arrive & settle | Save your PG owner's number | Your PG | Phone | Ask about water and power timings on day 1 | pg |

**About `for`:** the plan is personalised. Write `all` for tasks everyone does, `hostel` for hostel-only tasks, and `pg` for tasks only students in a PG need.

**Bonus (if you have time):** Open our app's design on Nanditha's laptop or in screenshots and note anything that looks off or confusing. You're our UI eye! 👀

---

## Nanditha

### Task 1: Check the hackathon rules (15 min)
- [ ] Is code written **before** the event allowed? (Do we need a fresh repo?)
- [ ] Are AI coding tools allowed?
- [ ] Submission format: GitHub link? Video? Slides?
- [ ] Demo time limit?

### Task 2: Emergency numbers (20 min)

⚠️ **Official sources only** (college website, ID card, hostel notice board, government websites). Never from Google search snippets, AI or guesses.

**Fill in the "Emergency" tab:**

| name | number | source | verified |
|------|--------|--------|----------|
| National emergency | 112 | Government of India | yes |
| Ambulance | 108 | Government of India | yes |
| Campus security | | | |
| Hostel warden | | | |
| Health centre | | | |
| Nearest hospital | | | |
| Anti-ragging helpline | | | |

### Task 3: Create and share the Google Sheet (10 min)
1. Go to **https://sheets.google.com** → **Blank spreadsheet**
2. Name it **SettleIn Data**
3. Create tabs: `Places`, `Tips`, `Plan`, `Buddies`, `Emergency`, `Questions`, `FAQs`
4. Copy the column headers from this file into row 1 of each tab
5. Click **Share** → "Anyone with the link" → **Editor** → copy the link to the team group

---

## Bring to the hackathon (everyone)

- [ ] Laptop + charger
- [ ] Phone + charger (and a **phone hotspot** ready in case the Wi-Fi is slow)
- [ ] Extension board (one per team)
- [ ] College ID card
- [ ] Water bottle and snacks 🍫

---

**Thank you, team! Every tip and place you collect tonight shows up in the app tomorrow. 💚**
