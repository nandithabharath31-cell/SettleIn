# SettleIn Database Design

> ⚠️ **Superseded by D-26 and D-29.** The design in use is the team's `docs/database/` (01_setup.sql + data CSVs), adapted in `Backend/app/db.py`; Supabase SQL: `Backend/db/supabase_schema.sql`.
>
> Earlier note (2026-10-17 evening): This was the Supabase Auth design. The tables actually used are defined in Python in `Backend/app/db.py` (SQLAlchemy): `users` (with bcrypt `password_hash` and `is_verified`), `email_otps`, `places`, `tips`, `tip_votes`, `tip_reports`, `plan_progress`, `buddy_requests`, `messages`. They run on a local SQLite file, or on Supabase PostgreSQL when `DATABASE_URL` is set. The rules below (one vote per senior, 3 votes = Verified, never vote on your own tip, editing resets votes, 3 reports hide a tip) still apply and are enforced in the backend. Kept for history.


The approved design for our Supabase (PostgreSQL) database. Step 0.7 turns this into `Backend/db/schema.sql`.
Approved by Nanditha on 2026-10-17, merging the design review (D-5 revised, D-22 to D-25) with D-19 (PES-email login), D-20 (official FAQs) and D-21 (tip locations). Decisions (D-x) are in [DECISIONS.md](DECISIONS.md); requirement IDs in [REQUIREMENTS.md](REQUIREMENTS.md). [IDEATHON.md](IDEATHON.md) section 9 summarises this file for judges.

**Not in the database, on purpose:**
- the 7-day plan (`Frontend/src/data/plan.json`, D-13)
- the emergency numbers and what-to-do cards (`Frontend/src/data/emergency.json`, A-3)
- personal emergency contacts and 7-day checkbox progress (browser storage, D-11, D-25)
- the student's own location (D-11, D-21)

**Passwords, emails and email codes are never in our tables**: Supabase Auth keeps them (D-17, D-19).

---

## Overview

```
auth.users  (Supabase Auth: <SRN>@stu.pes.edu, hashed password, 6-digit email codes)
     │ 1 verified login account ↔ 1 student (students.user_id)
students ─────────┬──< tips >──── places ──(added_by)── students
  (SRN, profile)  │      └──< tip_votes      (true / not_true / outdated / report)
                  ├──< buddy_requests ──< messages
                  └──< buddy_reports
official_faqs  (stands alone: official PES answers collected by the team)
```

**8 tables + 3 views.** Every table has `id bigint generated always as identity primary key` and `created_at timestamptz not null default now()` (not repeated below).

---

## Tables

### `students`: one row per student (ID-1, ID-3, BD-3, D-19, D-22)
| Column | Type | Rules | Notes |
|--------|------|-------|-------|
| `user_id` | uuid | unique, nullable, references `auth.users(id)` **on delete set null** | Set only **after the 6-digit code is verified** (D-19). Empty for seniors seeded from the Google Sheet until they register (D-22) |
| `srn` | text | not null, **unique**, must match `^PES[12]UG[0-9]{2}[A-Z]{2}[0-9]{3}$` | Stored in capitals, e.g. `PES1UG24CS101`. The login email is always `<srn>@stu.pes.edu` and lives in Supabase Auth |
| `join_year` | int | **generated** from the SRN: `2000 +` the two digits after `UG` | `PES1UG24…` → 2024 |
| `name` | text | nullable | Filled in at onboarding |
| `branch` | text | nullable | e.g. CSE, ECE |
| `home_state` | text | nullable | e.g. Kerala |
| `languages` | text[] | not null, default `'{}'` | A list, e.g. `{Malayalam,English}` |
| `stay_type` | text | nullable, one of `hostel`, `pg` | Personalises the 7-day plan (D-13) |
| `buddy_opt_in` | boolean | not null, default false | Hometown Buddy is opt-in (BD-3) |
| `short_intro` | text | nullable | One friendly line |
| `onboarded_at` | timestamptz | nullable | Empty means the app shows onboarding |

**Senior or fresher** is decided in the **backend** from `join_year` and one setting `FRESHER_YEAR = 2026` (D-19). That's the only yearly maintenance. The backend also works out `year_of_study = FRESHER_YEAR - join_year + 1`.

No phone numbers, no social handles, no passwords, ever.

### `places`: one map pin (MP-1 to MP-7, D-7, D-12, D-21)
| Column | Type | Rules |
|--------|------|-------|
| `name` | text | not null |
| `category` | text | not null, one of `Campus`, `Food & mess`, `Print & xerox`, `ATM & bank`, `Health`, `Daily needs`, `Laundry`, `Metro & bus`, `Safety` |
| `latitude`, `longitude` | double precision | not null |
| `timings` | text | nullable, e.g. "8 AM – 9 PM" |
| `walk_minutes` | int | nullable, ≥ 0 |
| `senior_tip` | text | nullable |
| `added_by` | bigint | nullable, references `students(id)` on delete set null. **Empty = added by our team**; filled = a senior dropped this pin with a tip (D-21) |

`Campus` is only for the main gate pin, which the map centres on and measures the 2 km limit from.

### `tips`: one senior tip (ST-1 to ST-11)
| Column | Type | Rules |
|--------|------|-------|
| `author_id` | bigint | not null, references `students(id)` on delete cascade |
| `title` | text | not null |
| `body` | text | not null (no length or content rules, D-6) |
| `category` | text | not null, one of `Food`, `Print`, `SIM`, `Money`, `Transport`, `Hostel`, `Health`, `Shopping`, `College`, `Laundry`, `Other` (D-23) |
| `place_id` | bigint | nullable, references `places(id)` on delete set null |
| `edited_at` | timestamptz | not null, default now() |

### `tip_votes`: one person's vote on one tip (D-4, D-5)
| Column | Type | Rules |
|--------|------|-------|
| `tip_id` | bigint | not null, references `tips(id)` on delete cascade |
| `voter_id` | bigint | not null, references `students(id)` on delete cascade |
| `vote` | text | not null, one of `true`, `not_true`, `outdated`, `report` |
| `voted_at` | timestamptz | not null, default now() |

**unique (`tip_id`, `voter_id`)**: one vote per person per tip. Voting again **replaces** your vote and updates `voted_at`. This is also how a senior re-confirms a tip.

### `official_faqs`: official PES answers (AI-9, D-20)
| Column | Type | Rules |
|--------|------|-------|
| `question` | text | not null, copied from the official page |
| `answer` | text | not null, copied (shortened only if very long) |
| `topic` | text | nullable, e.g. ID card, Attendance, Fees, Portal, Hostel rules |
| `keywords` | text[] | not null, default `'{}'`: extra words to match (e.g. `{lost id,identity card}`) |
| `source_url` | text | not null: the official PES page |
| `checked_on` | date | not null: when our team last checked it |

Only our team adds FAQs (`seed.sql` or the Supabase dashboard). No votes, never shown as tips.

### `buddy_requests`: one "Say hi" (BD-4 to BD-6)
| Column | Type | Rules |
|--------|------|-------|
| `from_student_id` | bigint | not null, references `students(id)` on delete cascade |
| `to_student_id` | bigint | not null, references `students(id)` on delete cascade |
| `status` | text | not null, default `pending`, one of `pending`, `accepted`, `declined`, `blocked` |
| `blocked_by` | bigint | nullable, references `students(id)` |
| `responded_at` | timestamptz | nullable |

- check `from_student_id <> to_student_id`
- **unique index on (least(from, to), greatest(from, to))**: one request per pair, in either direction

### `messages`: one chat message (BD-6, BD-9)
| Column | Type | Rules |
|--------|------|-------|
| `request_id` | bigint | not null, references `buddy_requests(id)` on delete cascade |
| `sender_id` | bigint | not null, references `students(id)` on delete cascade |
| `body` | text | not null, 1–1000 characters |

Index on (`request_id`, `created_at`) so "new messages since…" (polling every 3 s, D-9) stays fast.

### `buddy_reports`: one report against a student (BD-7)
| Column | Type | Rules |
|--------|------|-------|
| `reported_id` | bigint | not null, references `students(id)` on delete cascade |
| `reporter_id` | bigint | not null, references `students(id)` on delete cascade |
| `reason` | text | nullable |

unique (`reported_id`, `reporter_id`); check `reported_id <> reporter_id`. The team reviews a report by deleting its row in the Supabase Table Editor.

---

## Views (calculated when asked, nothing stored)

All views use `security_invoker = on` (they follow the same access rules as the tables underneath).

### `student_profiles`
All `students` columns, plus `in_buddy_pool` = `buddy_opt_in` and onboarded and **no row in `buddy_reports`** against them.

### `tip_status`
All `tips` columns, plus the author's `name`, `srn` and `join_year`, the place's `name`, `latitude`, `longitude`, and:
| Column | How it's calculated |
|--------|---------------------|
| `true_votes` | number of `true` votes |
| `flag_votes` | number of `not_true` + `outdated` + `report` votes |
| `last_true_vote_at` | newest `voted_at` of a `true` vote |
| `status` | `hidden` if `flag_votes >= 3` → else `verified` if `true_votes >= 3` and `last_true_vote_at` within 90 days → else `outdated` if `true_votes >= 3` → else `unverified` |

- Votes where `voter_id = author_id` are **never counted**, even if one slips past the backend.
- Ask SettleIn uses only `status = 'verified'` (AI-1).
- The Senior Tips page shows `verified`, `outdated` ("May be outdated") and `unverified`, and never shows `hidden`.

### `map_places` (D-21, MP-7)
Every team place (`added_by` empty), plus each senior-added place that has at least one tip with `status = 'verified'`. The Student Map reads this view, so a senior's new pin appears only after 3 seniors confirm its tip.

---

## Where each rule is enforced

| Rule | Enforced by |
|------|-------------|
| SRN format; one account per SRN; one vote per person per tip; one request per pair; message length; allowed categories and statuses | **Database** (constraints above) |
| Registration: SRN + password (8+ characters, a letter and a number) → Supabase Auth account for `<SRN>@stu.pes.edu`, 6-digit code emailed; **the `students` row is linked only after the code is verified**. If a seeded student with that SRN exists and has no account, the account attaches to that row (D-19, D-22) | Backend + Supabase Auth |
| Fresher/senior from `join_year` and `FRESHER_YEAR` | Backend (one setting) |
| Only seniors post tips or vote true / not_true / outdated (anyone can `report`) | Backend |
| Never vote on your own tip | Backend (and the view ignores such votes) |
| Editing a tip (text, category or **pin**) **deletes its true / not_true / outdated votes, keeps reports**, sets `edited_at`; a **hidden** tip can't be edited; only the author can edit (D-5, D-21) | Backend |
| New pins: within **2 km** of the `Campus` place; "Is it this one?" if the same category has a place within **30 m** (D-21) | Backend (and the map picker) |
| Seniors can't send the first request to a fresher; a senior accepts at most 3 freshers | Backend |
| Only the two people in a conversation can read or send its messages; blocked conversations get no new messages | Backend |
| Buddy match score: home state 3 + each shared language 2 + branch 1; two lists (seniors up to 3, freshers up to 5) (D-24) | Backend, in Python |
| Ask SettleIn matching on verified tips **and** `official_faqs` (keywords → category/topic, top 6, FAQs first for college rules) (D-10, D-20, D-24) | Backend, in Python |

## Security
- **Row Level Security on** for all 8 tables, with **no policies**: the public/publishable key can't read or write anything (A-7).
- The backend uses the **secret key** (role `service_role`), which bypasses RLS. Grant it:
  - `select, insert, update, delete` on all tables
  - `select` on the 3 views
  - `usage` on the sequences behind the `id` columns

## What adding things later means
| Later feature | Change needed |
|---------------|---------------|
| Forgot password | Same email setup as D-19; one more page |
| PG students (`PES1PG…` SRNs) | One change in the SRN rule |
| Moderator dashboard / moving pins | Reads `tip_status`, `tip_votes`, `buddy_reports`, `places.added_by`; maybe a `reviewed_at` column |
| Supabase Realtime chat | Works on `messages` as it is (plus browser access rules at that time) |
| Hostel/PG reviews, clubs hub | New tables only |
| 7-day progress saved to the account | New table `plan_progress`; nothing existing changes |
| More colleges and cities | A `colleges` table plus a `college_id` on `students`, `places`, `tips` |
