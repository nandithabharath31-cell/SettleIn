# SettleIn Frontend

The React + Vite app that students see and click: the landing page, login (Register → 6-digit code → Home), the dashboard and one page per feature. Design: [docs/PROTOTYPE.md](../docs/PROTOTYPE.md).

For the full project overview, see the [main README](../README.md).

## Run it
```
npm install      # first time only
npm run dev      # start dev server -> http://localhost:5173 (or the next free port)
npm run lint     # check the code for common mistakes
npm run build    # make a production build in dist/
```

## Where things are
```
src/
  main.jsx     # starting point: puts the <App /> component on the page
  App.jsx      # sidebar, top bar, page switching, login guard
  App.css      # styles for the app
  pes.js       # SRN rules for the live badges on Register
  index.css    # base styles for the whole page
  data/        # (to add) local data: emergency.json
  pages/       # Landing, Login, Register, Verify, AuthLayout (+ their .css); feature pages next
  api.js       # all calls to the backend in one place; adds the login token
```

## Rules
- The frontend only talks to our FastAPI backend (http://localhost:8000, or `VITE_API_URL` from `.env.local` if the backend runs on another port), always through functions in `src/api.js`. The login token is kept in `localStorage` and sent as `Authorization: Bearer ...`. The top bar shows "Backend online" when it can reach it. It never talks to Supabase or Gemini directly, and it never holds any secret keys.
- Emergency Card numbers live in `src/data/emergency.json` so they work offline.
- Page switching uses `useState` in `App.jsx` for now. `react-router-dom` is installed but not used yet.
