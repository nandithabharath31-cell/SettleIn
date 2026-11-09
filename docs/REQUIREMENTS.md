# SettleIn Requirements

Every promise our pitch deck makes (slides **and** speaker notes), and which build step delivers it.
This is the checklist we design against: **before each step, check the rows it touches.**
If a design can't keep a promise here, raise it before building, and record the choice in [DECISIONS.md](DECISIONS.md).

Source: `docs/SettleIn by MOSAIC– Mystara 2.0 .pptx`. "S8n" means slide 8, speaker notes.
Audit: 2026-10-16. Updated with decisions: 2026-10-17 (all decided, D-1 to D-28). Tables in use: `Backend/app/db.py` (D-26).

> **Step numbers:** rows below still use the old 24-hour step numbers. In the 3-hour sprint ([PLAN.md](PLAN.md)) they map to: 0.7–0.9 and 1.1–1.4 → **S1–S2** (accounts) · 2.1–2.3 → **S3** · 2.4–2.6 → **S4** · 3.1–3.7 → **S5** · 4.x → **S6** · 5.x → **S7**. Items on the sprint cut list are marked in D-27.

**Status key**
- ✅ Planned: a step in [PLAN.md](PLAN.md) builds it (step number shown)
- ❓ Waiting: planned, but details wait on an open decision
- ✖️ Dropped: decided not to build; the pitch wording must be updated (step 5.4)
- 🔜 Next: the deck's roadmap puts it after the hackathon, so not needed for the MVP
- ✔️ Done

---

## 1. Identity and app structure
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| ID-1 | Register with **SRN + password**; the email is `<SRN>@stu.pes.edu`, filled in automatically. Log in with SRN or PES email + password. "Senior" comes from the SRN year (26 = fresher) | S8n, S14, S14n; D-1, D-19, D-26 | ✔️ S2 |
| ID-2 | One app, two views: freshers see Plan, Map, Chat, Buddy; seniors also get a **Contribute** tab | S8n; D-2 | ✅ 1.4 |
| ID-3 | Onboarding: hostel or PG, home state, language, branch | S8 (step 1); D-3 | ✔️ S2 (inside Register; branch comes from the SRN) |
| ID-4 | First week is **personalised** | S9; D-13 | ✅ 2.3 |
| ID-5 | Only **PES student emails** (`@stu.pes.edu`) that match the SRN can register | S11 (Next), S14n; D-19 | ✔️ S2 |
| ID-6 | Emergency Card opens **before** logging in | S5, S8, S8n | ✅ 2.1 |
| ID-7 | All other pages need login; stay logged in until logout | D-17 | ✔️ S2 (token kept until Log out) |
| ID-8 | Email proven with a **6-digit code** before the account works; code expires in 10 min, can be resent | D-19, D-26 | ✔️ S2 (codes are emailed once `SMTP_USER`/`SMTP_PASS` are set; until then printed in the backend console) |
| ID-9 | Password: at least **8 characters with a letter and a number**; repeated wrong attempts slowed down | D-19 | ✔️ S2 for the password rule and max 5 wrong code tries; slowing repeated wrong **login** passwords not built yet |

## 2. Senior Tips (and the Contribute tab)
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| ST-1 | Only seniors can post tips | S14 | ✅ 3.2 |
| ST-2 | Tip shows senior's name and year, never anonymous | S14, S14n | ✅ 3.3 |
| ST-3 | Add tip: choose a category and set the **exact location**: pick a place, drop and drag a pin, or use my current location (within 2 km of campus) | S14n; D-7, D-21, D-23 | ✅ 3.4 |
| ST-3b | Tip limited to **200 characters** | S14n | ✖️ D-6 |
| ST-4 | Form blocks phone numbers, links, UPI IDs (and naming individuals) | S14, S14n | ✅ S5 (D-27 reverses D-6) |
| ST-5 | New tip is **Unverified**; AI ignores it | S14n | ✅ 3.2, 3.5 |
| ST-6 | **Help verify** list for seniors with **True / Not true / Outdated** buttons | S14n; D-4 | ✅ 3.4 |
| ST-7 | 3 *other* seniors confirm → Verified. One vote each, **never on your own tip** | S6, S14; D-4 | ✅ 3.2 |
| ST-8 | **Editing resets the votes**; seniors can edit their own tips | S8n, S14; D-5 | ✅ 3.2, 3.4 |
| ST-9 | **3 reports hide a tip** until the team reviews it in Supabase | S14, S14n; D-4 | ✅ 3.2 |
| ST-10 | Not re-confirmed for **90 days** → "May be outdated", AI stops using it | S14, S14n; D-5 | ✅ 3.2 |
| ST-11 | Every tip carries "student experience, not official advice" | S14n | ✅ 3.3 |
| ST-12 | Health, safety, emergency numbers, college rules come only from official sources, never tips | S14n | ✅ rule (2.1) |
| ST-13 | Real tips from seniors, imported into Supabase | S11n; D-14, D-22 | ✅ 3.1 (~20 tips, not 50) |
| ST-14 | Moderator dashboard | S11 (Next) | 🔜 |

## 3. Ask SettleIn (AI chat)
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| AI-1 | Answers **only** from verified, **recent** tips **and official PES FAQs**; says it doesn't know yet if none match | S5, S6, S7n; D-20 | ✅ 3.5 |
| AI-2 | Matching: database search + keyword-to-category list (print, xerox, photocopy → Print) | S7n | ✅ 3.5 (D-10) |
| AI-3 | Top **6** tips and FAQs sent to Gemini with the rule "answer only from these" | S7n; D-20 | ✅ 3.5 (D-10, D-20) |
| AI-4 | Answer shows **which tips** it used ("Verified by 12 seniors") | S7, S7n | ✅ 3.5, 3.6 (D-10) |
| AI-5 | Follow-up chips, e.g. **Show on map** | S7, S7n | ✅ 3.5 (D-10) |
| AI-6 | Emergency questions show the **Emergency Card** instead | S7n | ✅ 3.5, 3.6 (D-10) |
| AI-7 | **No-AI fallback**: if Gemini fails, list the matching tips | S7n, S10n | ✅ 3.5 (D-10) |
| AI-8 | Suggested questions | (plan) | ✅ 3.6 |
| AI-9 | **Official PES FAQs** collected by the team with a source link and date; labelled **📘 Official PES FAQ** in answers; the FAQ wins if a tip disagrees; never turned into tips | D-20 | ✅ 3.1b, 3.5, 3.6 |

## 4. First 7 Days Plan
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| PL-1 | Day 1–7 checklist | S7, S7n | ✅ 2.3 (3–4 tasks per day, D-14) |
| PL-2 | Each task: where to go, what to carry, senior tip | S6, S8 | ✅ 2.3 |
| PL-3 | Each task **linked to the map** | S6, S7n | ✅ 2.6 |
| PL-4 | Personalised: tasks marked all / hostel / pg | S9; D-13 | ✅ 2.3 |

## 5. Student Map
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| MP-1 | Places picked by seniors, walking distance, stored in Supabase | S7n; D-7, D-14 | ✅ 2.4 (~15 places, not 40) |
| MP-2 | **8 categories**: Food & mess, Print & xerox, ATM & bank, Health, Daily needs, Laundry, Metro & bus, Safety | S7n; D-12 | ✅ 2.4, 2.5 |
| MP-3 | Metro stations and bus stops (added by hand) | S5, S7n, S11; D-12 | ✅ 2.4 |
| MP-4 | Each pin: walking time + senior tip | S7, S7n | ✅ 2.5 |
| MP-5 | **Directions** opens Google Maps | S7, S7n; D-12 | ✅ 2.5 |
| MP-6 | Seniors add map pins (with their tips) | S11 (Next); D-21 | ✅ 3.4 (moved into the MVP, D-21) |
| MP-7 | A senior's new pin shows on the map **only after its tip is Verified**; reviewers see the pin in Help verify | D-21 | ✅ 2.4, 3.4 |

## 6. Emergency Card
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| EM-1 | Red header button opens it from any screen | S8n | ✔️ exists |
| EM-2 | 112, 108, campus security, warden/PG owner, health centre, anti-ragging | S8 | ✅ 2.1 |
| EM-3 | **Nearest hospital** | S8n | ✅ 2.1 |
| EM-4 | Official numbers only, checked by the team; never AI or tips | S8, S8n | ✅ 2.1 |
| EM-5 | Up to **3 personal contacts** saved on the phone | S8n | ✅ 2.2 |
| EM-6 | **Share my location**: opens WhatsApp with a Google Maps link | S8, S8n | ✅ 2.2 (D-11) |
| EM-7 | **What-to-do cards**: medical, lost phone/wallet, ragging/harassment, unsafe at night | S8n | ✅ 2.2 |
| EM-8 | Live location SOS | S11 (Later) | 🔜 |

## 7. Hometown Buddy
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| BD-1 | Two lists: **seniors** to guide you (up to 3) and **freshers** from home (up to 5) | S6n, S7; D-8 | ✅ 4.1 |
| BD-2 | Matching score: home state 3 pts, each shared **language** 2 pts, branch 1 pt | S6n; D-8 | ✅ 4.1 |
| BD-3 | **Opt-in** only | S6, S6n; D-8 | ✅ 1.3, 4.1 |
| BD-4 | ~~Seniors take **max 3** freshers~~ **Removed (D-33):** no limit; each senior accepts or declines every request | S6, S6n; D-8, D-33 | ✖️ dropped: update slide 6 wording |
| BD-5 | Seniors **never message first** | S6, S6n; D-8 | ✅ 4.2 |
| BD-6 | Say hi → accept → in-app chat; **no phone numbers** shown | S6, S7 | ✅ 4.2, 4.3 |
| BD-7 | **Report & block**; a reported user leaves the buddy pool | S6, S6n; D-8 | ✅ 4.4 |
| BD-8 | Anti-ragging helpline one tap away | S6, S6n; D-8 | ✅ 4.4 |
| BD-9 | People can only read **their own** conversations (checked by the backend) | S10n; D-9 | ✅ 4.3 |
| BD-10 | New messages arrive instantly (Supabase Realtime) | S10, S10n; D-9 | ✅ 4.5 (optional; polling every 3 s in 4.3) |
| BD-11 | Buddy request alerts | S11 (Next) | 🔜 |

## 8. Tech, hosting and demo
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| TE-1 | React + Vite; Tailwind + shadcn/ui | S10 | ✔️ React; Tailwind skipped (A-1) |
| TE-2 | FastAPI REST API for every feature | S10 | ✅ |
| TE-3 | Supabase PostgreSQL | S10 | ✔️ 0.6 |
| TE-4 | React Leaflet + OpenStreetMap | S10 | ✅ 2.5 |
| TE-5 | Hosting on Vercel + Render, ₹0 | S10 | ✅ 5.2 (optional) |
| TE-6 | Every feature except the chat works with no AI | S10n | ✅ by design |
| DM-1 | Demo: a senior posts a tip, **three** seniors confirm it, a fresher asks and the answer cites it; then Say hi → accept → first message | S11n; D-15 | ✅ 5.3 |
| DM-2 | Team work split | S2n; D-16 | ✔️ owners stay as in PLAN.md |
| DM-3 | Pitch deck matches what we built (D-6, D-9, D-14, D-15, D-19 PES login, D-20 FAQs, D-21 senior pins) | audit | ✅ 5.4 |

## Mystery feature (hackathon, 2026-10-18)
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| FA-1 | PES staff (official email: name without spaces + `@pes.edu`) can sign up, proven with a 6-digit code | Hackathon mystery brief; D-30 | ✔️ S6b |
| FA-2 | Faculty give tips on how to take their class (textbooks, separate notebook, etc.) | Hackathon mystery brief; D-30 | ✔️ S6b |
| FA-3 | Students see class tips by subject, and Ask SettleIn uses them, labelled "PES faculty" | D-30 | ✔️ S6b |
| FA-4 | Students can't sign up as faculty (`@stu.pes.edu` rejected) | D-30 | ✔️ S6b |
