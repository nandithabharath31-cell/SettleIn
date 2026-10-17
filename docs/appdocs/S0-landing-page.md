# Step S0: Landing page like the prototype

**Date/time:** 2026-10-17, evening (start of the 3-hour sprint)
**Owner:** Nanditha
**Status:** Done

## Goal
Give SettleIn the same first page as our prototype, so judges see one consistent design, and save the prototype in `docs/` so every later feature is built to match it.

## What we did
1. Saved the prototype reference: `docs/PROTOTYPE.md` (Figma link, which screen each sprint step builds, colours and fonts) and the landing-page screenshot in `docs/prototype/`.
2. Rewrote `docs/PLAN.md` as a 3-hour sprint (S0–S7). The old 24-hour plan is kept in a collapsed section.
3. Recorded decisions D-26 (our own login: bcrypt + 6-digit code + JWT, SQLite/Supabase), D-27 (sprint scope) and D-28 (prototype look) in `docs/DECISIONS.md`.
4. Built the landing page as a new React component, `src/pages/Landing.jsx`, with its own stylesheet.
5. Made the landing page the first thing the app shows; changed the rest of the app to the navy/amber/cream colours and Fraunces headings.

## Files created / changed
| File | Change | Why |
|------|--------|-----|
| `Frontend/src/pages/Landing.jsx` | New | The landing page: hero, Ask SettleIn phone mock, skyline, problem, pillars, how it works, features, Emergency banner, team |
| `Frontend/src/pages/Landing.css` | New | Its styles; one-column layout on phones |
| `Frontend/src/App.jsx` | `activePage` starts at `"Landing"`; Landing shown full-screen; logo goes back to Landing | Landing opens first |
| `Frontend/src/App.css` | Colours changed to navy/amber/cream; `--green-*` variables renamed `--brand-*`; headings use Fraunces | Match the prototype |
| `Frontend/src/index.css` | Loads Fraunces instead of Manrope; base colours | Same |
| `docs/PROTOTYPE.md`, `docs/prototype/landing-page.png` | New | Reference for every feature |
| `docs/PLAN.md`, `docs/DECISIONS.md`, `CLAUDE.md`, `AGENTS.md`, `README.md` | Updated | Sprint plan and D-26–D-28 |

## New concepts explained
- **Component in its own file:** `Landing.jsx` exports one function, `Landing`. `App.jsx` imports it and shows it with `<Landing ... />`, like using a custom HTML tag.
- **Props as callbacks:** Landing doesn't know about pages. App gives it functions (`onStart`, `onLogin`, `onEmergency`); a button calls one, and App switches the page.
- **Inline SVG:** the skyline is drawn with shapes (`rect`, `circle`, `polygon`) right inside the JSX, so there's no image file to load.
- **CSS grid with `repeat(3, 1fr)`:** three equal columns; the `@media` rules change it to one column on phones.

## How it works
Opening the app shows `Landing`. "I'm a fresher", "I'm a senior", "Get started" and "Log in" open Home for now; in step S2 they will open Register and Login. "Emergency Card" opens the Emergency Card page with no login.

## How to run and test
```
cd Frontend
npm run dev
```
Open http://localhost:5173. You should see the navy hero with "Find your way. Find your people. Feel at home." Click **How it works** (scrolls down), **Emergency Card** (opens the card), **I'm a fresher** (opens Home), and the SettleIn logo in the sidebar (back to the landing page). Shrink the window to phone width: everything stacks into one column.
`npm run lint` and `npm run build` both pass.

## Problems we hit and how we fixed them
- **Mobile overflow:** grid columns didn't shrink below their content. Fixed with `min-width: 0` on grid items; the small "Emergency Card saved" note is hidden on narrow screens.
- **Thin button text:** `font: inherit` on buttons reset the bold weight. Changed to `font-family: inherit`.
- **Another app on port 4173:** a different SettleIn build was already running there, so `vite preview` showed the wrong page. Use `npm run dev` (5173) or pick another port.

## What judges might ask
- **Is the landing page the same as the prototype?** Yes. Same sections, colours and copy; see `docs/prototype/landing-page.png`.
- **Why no Tailwind?** Plain CSS was faster for our team (decision A-1); the look is the same.
