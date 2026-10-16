// main.jsx: the starting point of the React app.
// index.html has one empty <div id="root">. This file finds that div and
// tells React to draw our whole <App /> component inside it.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// createRoot() connects React to the #root div; render() draws <App /> there.
// StrictMode only runs in development: it double-checks our components and
// warns us about common mistakes. It doesn't show anything on screen.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
