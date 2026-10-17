# Ideathon: Figma interactive prototype

**Date/time:** 2026-10-17 (version 2, same day: PES login, official FAQs, tip locations)
**Owner:** Nanditha (built with Claude Code through the Figma connector)
**Status:** Done

## Goal
For the ideathon round, show judges a clickable prototype of SettleIn covering all six features, with **both the fresher and senior views**, before the real app is fully coded. The design matches the existing React app (same colours and fonts), so the prototype and the final app look the same.

## Prerequisites
- A Figma account (ours: free Starter plan, Nanditha's team).
- [IDEATHON.md](../IDEATHON.md) and decisions D-18 to D-21 in [DECISIONS.md](../DECISIONS.md) agreed. The prototype follows them.

## Account / sign-up
- Website: figma.com
- File: **"SettleIn – Interactive Prototype (Mystara 2.0)"** in Nanditha's Drafts: https://www.figma.com/design/3FnZ5zfbmkz2fwGnXCU1Nc
- Plan: free Starter. **Limit that matters:** on Starter, the Figma connector Claude uses allows only a few calls per month, so small edits are easiest to make by hand in Figma.

## What we did
1. Created a new Figma design file (version 1: 18 screens).
2. **Version 2** rebuilt it with **21 phone screens** (390 × 844, iPhone size) in three rows, plus a cover board. The new screens cover:
   - **D-19:** register with the SRN, so the PES email fills itself in, then a 6-digit code screen.
   - **D-20:** an Ask SettleIn answer that cites an **official PES FAQ**.
   - **D-21:** a **location picker** for seniors, and Help verify showing the pin.
3. Linked every button, tab, chip and card to its screen (Figma calls these *prototype interactions*: "On click → Navigate to").
4. Added three **flows** (starting points) for Present mode.

## What's in the file
| Row | Screens |
|-----|---------|
| Cover | How to view · PES login · What's updated · Three pillars · Design |
| **1 · Fresher: PES login and settle** | 01 Login (SRN or PES email) · 02 Register (SRN explained, email filled in, password rules) · 03 Verify PES email (6-digit code) · 04 Onboarding · 05 Home (fresher) · 06 First 7 Days · 07 Student Map |
| **2 · Fresher: solve and belong** | 08 Ask: senior tip answer · 09 Ask: **official PES FAQ** answer · 10 Ask: no answer + emergency · 11 Senior Tips · 12 Hometown Buddy · 13 Buddy chat · 14 Emergency Card |
| **3 · Senior: the Contribute tab** | 15 Home (senior) · 16 Add tip (with "Where is this?") · 17 **Set the location** (pick a place / drop a pin / my location, 2 km limit) · 18 Help verify (with the pin on a small map) · 19 Tip verified · 20 My tips · 21 Buddy requests |

**Flows (Present mode, left panel):**
- *1 · Fresher journey* starts at Login.
- *2 · Senior features* starts at the senior Home.
- *3 · Emergency Card (no login)*.

## New concepts explained
- **Frame:** a Figma "screen". Each phone screen is one frame.
- **Auto layout:** Figma's version of CSS flexbox. Items stack in a row or column with fixed gaps, so text never overlaps when it changes.
- **Prototype interaction:** a rule like "when this button is clicked, go to that frame". This is what makes the design clickable.
- **Flow / starting point:** where Present mode begins. We have one per story.
- **Present mode:** the ▶ button (top right) that opens the design like a real app.

## How to run and test (present it)
1. Open the file link above (log in to Figma as Nanditha, or share it with teammates: **Share → can view**).
2. Click **▶ Present** (top right). In the left panel, pick a flow.
3. Follow the demo story:
   - **Fresher journey:** Login → **Create an account** → Register (point at how `26` means fresher and the email fills itself in) → **Send code** → Verify → Onboarding → Home → First 7 Days → Show on map → Ask about it → chip **Lost my ID card?** (official FAQ answer) → chip *Is the office open Saturday?* (no answer + emergency) → Open Emergency Card → back.
   - **Senior features:** pick flow 2 → **Add a tip** → tap **Drop a pin** (location picker: 2 km ring, "drag to the exact door") → **Use this location** → **Post tip** → My tips. Then **Verify** → **✓ True** on "Cheapest printing" (see the pin on the small map) → Tip verified → See it in Ask SettleIn. Then **Requests** → **Accept** → chat.
4. The red **SOS** button works on every screen. **Hometown Buddy → Meera → Say hi** jumps to the senior's request screen, to show both sides of a buddy request.
5. Tip: in Present mode, set the device to **iPhone 14/15** (Options menu) so it shows in a phone frame.
6. **Backup:** export the three rows as PNGs (select a row background → Export) and keep them in the deck in case the Wi-Fi fails.

## Problems we hit and how we fixed them
- **Links failed inside Figma "sections".** Figma only allows click-through between screens placed directly on the page. We removed the sections and drew a plain rounded background behind each row instead.
- **Active tabs have no link.** The tab for the screen you're on isn't clickable, because Figma doesn't allow a screen to link to itself.
- **Emoji icons:** if an icon looks blank the first time the file opens, wait a second for Figma to load the emoji font.

## What judges might ask
- **Is this the real app?** It's the clickable design of the real app. The React app uses the same screens and colours and is being built step by step (see [PLAN.md](../PLAN.md)).
- **How do you stop fake seniors?** The email must be the SRN's own `@stu.pes.edu` address, proven with a 6-digit code. Year `26` = fresher, `25` or older = senior.
- **Does the AI make up college rules?** No. College-rule answers come from official PES FAQs our team collected, each with its source link, and are labelled separately from senior tips.
- **How do seniors put a tip in the right place?** Pick an existing place, drop and drag a pin, or use their location, within 2 km of campus. The pin shows on the map only after 3 seniors verify the tip.
- **Are the places, names and FAQ answers real?** Not yet. They are samples. Real ones come from seniors' tips, our team's research and official PES pages.
