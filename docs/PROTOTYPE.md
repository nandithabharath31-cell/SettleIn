# SettleIn Prototype: the reference for every feature

**Read this before building any feature.** The app must look and behave like the prototype. If the prototype, [PLAN.md](PLAN.md) and [SettleIn_Project_Explanation.pdf](SettleIn_Project_Explanation.pdf) disagree, stop and ask.

## Where the prototype is
- **Interactive Figma prototype (Present mode):** https://www.figma.com/proto/3FnZ5zfbmkz2fwGnXCU1Nc/SettleIn-%E2%80%93-Interactive-Prototype--Mystara-2.0-?node-id=92-134&p=f&t=Oy67wwvL1RrJkw0c-0&scaling=min-zoom&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=92%3A134&show-proto-sidebar=1
- **Design file (editable):** https://www.figma.com/design/3FnZ5zfbmkz2fwGnXCU1Nc
- **Landing page design:** [prototype/landing-page.png](prototype/landing-page.png) (full-page screenshot, 2026-10-17)
- **How the finished app works (features, rules, RAG, security):** [SettleIn_Project_Explanation.pdf](SettleIn_Project_Explanation.pdf)
- How the Figma file was built: [appdocs/ideathon-figma-prototype.md](appdocs/ideathon-figma-prototype.md)

## Screens and which build step delivers them
Status: ✔️ all screens built except 09 (official PES FAQ answer, on the cut list) and 17 (drop-a-pin location picker: "pick an existing place" is built). **Added beyond the prototype:** faculty sign-up, faculty Home and Class Tips (mystery feature, D-30).

| # | Prototype screen | Who | Sprint step ([PLAN.md](PLAN.md)) |
|---|------------------|-----|----------------------------------|
| — | Landing page (screenshot) | everyone | S0 |
| 01 | Login (SRN or PES email + password) | everyone | S2 |
| 02 | Register (SRN → email filled in, role/year/branch badges, password rules) | everyone | S2 |
| 03 | Verify PES email (6-digit code) | everyone | S2 |
| 04 | Onboarding "Tell us about you" (hostel/PG, home state, language, branch) | everyone | S2 |
| 05 | Home (fresher) | fresher | S3 |
| 06 | First 7 Days | fresher | S3 |
| 07 | Student Map | everyone | S4 |
| 08 | Ask SettleIn: answer from a senior tip | everyone | S5 |
| 09 | Ask SettleIn: answer citing an official PES FAQ | everyone | cut list |
| 10 | Ask SettleIn: "No verified tip yet" + emergency | everyone | S5 |
| 11 | Senior Tips | everyone | S5 |
| 12 | Hometown Buddy | everyone | S6 |
| 13 | Buddy chat | everyone | S6 |
| 14 | Emergency Card (no login) | everyone | S3 |
| 15 | Home (senior) | senior | S3 |
| 16 | Add tip | senior | S5 |
| 17 | Set the location (pick place / drop pin / my location) | senior | cut list (keep "pick a place") |
| 18 | Help verify (True / Not true / Outdated) | senior | S5 |
| 19 | Tip verified | senior | S5 |
| 20 | My tips | senior | S5 |
| 21 | Buddy requests (Accept / Decline) | senior | S6 |

## Visual style (from the landing page)
| Token | Value | Used for |
|-------|-------|----------|
| Navy | `#151e2c` | hero, dark cards, team section |
| Amber | `#f4a73b` | main buttons, "Feel at home.", highlighted card |
| Cream | `#f7f2ea` | page background |
| Red | `#e11d48` | Emergency Card banner and link |
| Headings | **Fraunces** (bold serif) | h1, h2 |
| Body | **DM Sans** | everything else |

Rules: one obvious action per audience (fresher / senior), Emergency Card visible on every screen without login, small uppercase amber "kicker" above each section heading, rounded 14px cards.

## Story to demo (from the prototype)
1. **Fresher:** Landing → I'm a fresher → Register (SRN `PES1UG26…`) → code → Onboarding → Home → First 7 Days → Show on map → Ask "Where can I print near campus?" → Emergency Card.
2. **Senior:** Log in as senior → Add a tip → Help verify → Tip verified → Buddy requests → Accept → chat.
3. **No login:** Landing → Emergency Card.
