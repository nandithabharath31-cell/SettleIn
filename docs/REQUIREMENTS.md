# SettleIn Requirements

Every promise our pitch deck makes (slides **and** speaker notes), and which build step delivers it.
This is the checklist we design against: **before each step, check the rows it touches.**
If a design can't keep a promise here, raise it before building, and record the choice in [DECISIONS.md](DECISIONS.md).

Source: `docs/SettleIn by MOSAIC– Mystara 2.0 .pptx`. "S8n" means slide 8, speaker notes.
Audit done: 2026-10-16.

**Status key**
- ✅ Planned: a step in [PLAN.md](PLAN.md) builds it
- ⚠️ Gap: promised but not in the plan yet. Needs a decision (see the decision number)
- 🔜 Next: the deck's roadmap puts it after the hackathon, so not needed for the MVP
- ✔️ Done

---

## 1. Identity and app structure
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| ID-1 | Seniors sign in with their **SRN**; "senior" is worked out from the SRN year | S8n, S14, S14n | ⚠️ D-1 |
| ID-2 | One app, two views: freshers see Plan, Map, Chat, Buddy; seniors also get a **Contribute** tab | S8n | ⚠️ D-2 |
| ID-3 | Onboarding: hostel or PG, home state, language, branch | S8 (step 1) | ⚠️ D-3 (plan has it as optional 4.1) |
| ID-4 | First week is **personalised** | S9 | ⚠️ D-13 |
| ID-5 | College-email login | S11 (Next), S14n | 🔜 |
| ID-6 | Emergency Card opens **before** logging in | S5, S8, S8n | ✅ 1.1 |

## 2. Senior Tips (and the Contribute tab)
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| ST-1 | Only seniors can post tips | S14 | ⚠️ D-1 |
| ST-2 | Tip shows senior's name and year, never anonymous | S14, S14n | ✅ 2.3 (needs year) |
| ST-3 | Add tip: choose category, optionally pick a place from the map list, up to **200 characters** | S14n | ⚠️ D-6, D-7 |
| ST-4 | Form blocks phone numbers, links, UPI IDs (and naming individuals) | S14, S14n | ⚠️ D-6 |
| ST-5 | New tip is **Unverified**; AI ignores it | S14n | ✅ 2.2 / 2.4 |
| ST-6 | **Help verify** list for seniors with **True / Not true / Outdated** buttons | S14n | ⚠️ D-4 (plan has one Confirm button) |
| ST-7 | 3 *other* seniors confirm → Verified. One vote each, **never on your own tip** | S6, S14 | ⚠️ D-1, D-4 (needs identity) |
| ST-8 | **Editing resets the votes**; seniors can manage (edit) their own tips | S8n, S14 | ⚠️ D-5 |
| ST-9 | **3 reports hide a tip** until the team reviews it in Supabase | S14, S14n | ⚠️ D-4 |
| ST-10 | Not re-confirmed for **90 days** → "May be outdated", AI stops using it | S14, S14n | ⚠️ D-5 |
| ST-11 | Every tip carries "student experience, not official advice" | S14n | ⚠️ (tiny, add to 2.3) |
| ST-12 | Health, safety, emergency numbers, college rules come only from official sources, never tips | S14n | ✅ rule (Emergency Card) |
| ST-13 | ~**50 real tips** collected via Google Form, imported as CSV | S11n | ⚠️ D-14 (plan says ~20) |
| ST-14 | Moderator dashboard | S11 (Next) | 🔜 |

## 3. Ask SettleIn (AI chat)
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| AI-1 | Answers **only** from verified, **recent** tips; says it doesn't know yet if none match | S5, S6, S7n | ✅ 2.4 (recency: D-5) |
| AI-2 | Matching: database search + keyword-to-category list (print, xerox, photocopy → Print) | S7n | ⚠️ D-10 |
| AI-3 | Top **6** tips sent to Gemini with the rule "answer only from these tips" | S7n | ⚠️ D-10 |
| AI-4 | Answer shows **which tips** it used ("Verified by 12 seniors") | S7, S7n | ⚠️ D-10 |
| AI-5 | Follow-up chips, e.g. **Show on map** | S7, S7n | ⚠️ D-10 |
| AI-6 | Emergency questions show the **Emergency Card** instead | S7n | ⚠️ D-10 |
| AI-7 | **No-AI fallback**: if Gemini fails, list the matching tips | S7n, S10n | ⚠️ D-10 |
| AI-8 | Suggested questions | (plan) | ✅ 2.5 |

## 4. First 7 Days Plan
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| PL-1 | Day 1–7 checklist, ~**25 tasks** (full list in S7 notes) | S7, S7n, S11n | ✅ 1.2 (count: D-14) |
| PL-2 | Each task: where to go, what to carry, senior tip | S6, S8 | ✅ 1.2 |
| PL-3 | Each task **linked to the map** | S6, S7n | ✅ 1.4 |
| PL-4 | Personalised (e.g. hostel vs PG tasks) | S9 | ⚠️ D-13 |

## 5. Student Map
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| MP-1 | ~**40 places** picked by seniors, walking distance | S7n, S11n | ⚠️ D-12 (plan says ~15) |
| MP-2 | **8 categories**: Food & mess, Print & xerox, ATM & bank, Health, Daily needs, Laundry, Metro & bus, Safety | S7n | ⚠️ D-12 (plan has 4 filters) |
| MP-3 | Metro stations and bus stops | S5, S7n, S11 | ⚠️ D-12 |
| MP-4 | Each pin: walking time + senior tip | S7, S7n | ✅ 1.3 |
| MP-5 | **Directions** opens Google Maps | S7, S7n | ⚠️ D-12 |
| MP-6 | Seniors add map pins | S11 (Next) | 🔜 |

## 6. Emergency Card
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| EM-1 | Red header button opens it from any screen | S8n | ✔️ exists |
| EM-2 | 112, 108, campus security, warden/PG owner, health centre, anti-ragging | S8 | ✅ 1.1 |
| EM-3 | **Nearest hospital** | S8n | ⚠️ D-11 |
| EM-4 | Official numbers only, checked by the team; never AI or tips | S8, S8n | ✅ 1.1 |
| EM-5 | Up to **3 personal contacts** saved on the phone | S8n | ⚠️ D-11 |
| EM-6 | **Share my location**: opens WhatsApp with a Google Maps link | S8, S8n | ⚠️ D-11 |
| EM-7 | **What-to-do cards**: medical, lost phone/wallet, ragging/harassment, unsafe at night | S8n | ⚠️ D-11 |
| EM-8 | Live location SOS | S11 (Later) | 🔜 |

## 7. Hometown Buddy
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| BD-1 | Two lists: **seniors** to guide you (up to 3) and **freshers** from home (up to 5) | S6n, S7 | ⚠️ D-8 |
| BD-2 | Matching score: home state 3 pts, each shared **language** 2 pts, branch 1 pt | S6n | ⚠️ D-8 (plan matches state only) |
| BD-3 | **Opt-in** only | S6, S6n | ⚠️ D-8 |
| BD-4 | Seniors take **max 3** freshers | S6, S6n | ⚠️ D-8 |
| BD-5 | Seniors **never message first** | S6, S6n | ⚠️ D-8 |
| BD-6 | Say hi → accept → in-app chat; **no phone numbers** shown | S6, S7 | ✅ 3.2 |
| BD-7 | **Report & block**; a reported user leaves the buddy pool | S6, S6n | ⚠️ D-8 |
| BD-8 | Anti-ragging helpline one tap away | S6, S6n | ⚠️ D-8 (link to Emergency Card) |
| BD-9 | People can only read **their own** conversations | S10n | ⚠️ D-9 |
| BD-10 | New messages arrive instantly (Supabase Realtime) | S10, S10n | ⚠️ D-9 (plan: optional 3.3) |
| BD-11 | Buddy request alerts | S11 (Next) | 🔜 |

## 8. Tech, hosting and demo
| ID | Requirement | Source | Status |
|----|-------------|--------|--------|
| TE-1 | React + Vite; Tailwind + shadcn/ui | S10 | ✔️ React; Tailwind skipped (decided, see DECISIONS) |
| TE-2 | FastAPI REST API for every feature | S10 | ✅ |
| TE-3 | Supabase PostgreSQL | S10 | ✔️ 0.6 |
| TE-4 | React Leaflet + OpenStreetMap | S10 | ✅ 1.3 |
| TE-5 | Hosting on Vercel + Render, ₹0 | S10 | ✅ 4.3 (optional) |
| TE-6 | Every feature except the chat works with no AI | S10n | ✅ by design |
| DM-1 | Demo: a senior posts a tip, more seniors confirm it, a fresher asks and the answer cites it; then Say hi → accept → first message | S11n | ⚠️ D-15 |
| DM-2 | Team work split as in the slide 2 notes | S2n | ⚠️ D-16 |
