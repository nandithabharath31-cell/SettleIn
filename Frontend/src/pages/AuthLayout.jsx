// AuthLayout.jsx: the shared frame around the Login, Register and Verify pages
// (prototype screens 01–03): a navy side panel with the tagline, and a white
// card for the form. Each page passes its form in as "children".

import "./Auth.css";

// AuthLayout
// Props:
//   title, subtitle: shown at the top of the card
//   onHome: called by the SettleIn logo (back to the landing page)
//   onEmergency: opens the Emergency Card (works without login)
//   children: the form itself
function AuthLayout({ title, subtitle, onHome, onEmergency, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-side">
        <button className="auth-logo" onClick={onHome}>
          📍 Settle<span>In</span>
        </button>
        <h2>
          Find your way.
          <br />
          Find your people.
          <br />
          <span>Feel at home.</span>
        </h2>
        <p>Only PES students and staff can join: a code sent to your PES email proves it's you.</p>
        <button className="auth-emergency" onClick={onEmergency}>
          🚨 Emergency Card — no login needed
        </button>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <h1>{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
