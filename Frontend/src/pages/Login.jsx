// Login.jsx: log in with SRN or PES email + password (prototype screen 01).
// On success the backend returns a login token (saved by api.js) and the
// student's profile, which we hand to App with onLoggedIn.
// If the account hasn't entered its 6-digit code yet, we go to Verify.

import { useState } from "react";
import { login } from "../api";
import AuthLayout from "./AuthLayout";

// Login
// Props:
//   onLoggedIn(user): called after a successful login
//   onNeedsCode({ login, email }): called when the account isn't verified yet
//   onRegister(): go to the Register page
//   onRegisterFaculty(): go to the faculty sign-up page
//   onHome(), onEmergency(): passed to the layout
function Login({ onLoggedIn, onNeedsCode, onRegister, onRegisterFaculty, onHome, onEmergency }) {
  const [loginValue, setLoginValue] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // handleSubmit: runs when the form is sent (button click or Enter key).
  async function handleSubmit(event) {
    // Stop the browser's default "reload the page" behaviour for forms.
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await login(loginValue, password);
      onLoggedIn(data.user);
    } catch (err) {
      if (err.detail?.code === "not_verified") {
        onNeedsCode({ login: err.detail.login, email: err.detail.email });
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  // fillDemo: fills in one of the demo accounts (for judges and teammates).
  function fillDemo(srn, demoPassword) {
    setLoginValue(srn);
    setPassword(demoPassword);
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in with your SRN or PES email and your SettleIn password."
      onHome={onHome}
      onEmergency={onEmergency}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          SRN or PES email (faculty: name@pes.edu)
          <input
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            placeholder="PES1UG26CS000, or your PES email"
            autoComplete="username"
            required
          />
        </label>

        <label>
          SettleIn password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {error && <p className="auth-error">{error}</p>}

        <button className="auth-submit" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="auth-switch">
        New to SettleIn? <button onClick={onRegister}>Create an account</button>
        {" · "}
        <button onClick={onRegisterFaculty}>PES faculty sign-up</button>
      </p>

      <div className="demo-box">
        <strong>Demo accounts</strong>
        <button onClick={() => fillDemo("PES1UG26CS999", "demo1234")}>
          Priya · Fresher
        </button>
        <button onClick={() => fillDemo("PES1UG24CS101", "senior1234")}>
          Anjali · Senior
        </button>
        <button onClick={() => fillDemo("anitharao@pes.edu", "faculty1234")}>
          Dr. Anitha · Faculty
        </button>
      </div>
    </AuthLayout>
  );
}

export default Login;
