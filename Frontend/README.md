# SettleIn Frontend

The React + Vite app that freshers see and click. It shows the dashboard and one page per feature.

For the full project overview, see the [main README](../README.md).

## Run it
```
npm install      # first time only
npm run dev      # start dev server -> http://localhost:5173
npm run lint     # check the code for common mistakes
npm run build    # make a production build in dist/
```

## Where things are
```
src/
  main.jsx     # starting point: puts the <App /> component on the page
  App.jsx      # sidebar, dashboard, and switching between pages
  App.css      # styles for the app
  index.css    # base styles for the whole page
  data/        # (to add) local data: emergency.json, plan.json
  pages/       # (to add) one component per feature page
  api.js       # all calls to the backend in one place
```

## Rules
- The frontend only talks to our FastAPI backend (http://localhost:8000), always through functions in `src/api.js`. The top bar shows "Backend online" when it can reach it. It never talks to Supabase or Gemini directly, and it never holds any secret keys.
- Emergency Card numbers live in `src/data/emergency.json` so they work offline.
- Page switching uses `useState` in `App.jsx` for now. `react-router-dom` is installed but not used yet.
