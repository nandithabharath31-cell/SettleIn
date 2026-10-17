// Login.jsx: log in (prototype screen 01). Two ways:
//   1. "Email me a code" (main): type your PES email (<SRN>@stu.pes.edu or
//      name@pes.edu). A unique 6-digit code goes to that Outlook inbox; typing
//      it on the next page logs you in. No password needed.
//   2. "Use password instead": SRN or PES email + your SettleIn password
//      (also used by the demo accounts).
// A PES email with no account yet opens the right sign-up page, pre-filled.

import { useState } from "react";
import { login, requestLoginCode } from "../api";
import AuthLayout from "./AuthLayout";

const STUDENT_EMAIL = /^pes[12](ug|pg)\d{2}[a-z]{2}\d{3}@stu\.pes\.edu$/;
const FACULTY_EMAIL = /^[a-z]+(\.[a-z]+)*@pes\.edu$/;

// Login
// Props:
//   onLoggedIn(user): called after a successful password login
//   onNeedsCode({ login, email, demoMode, purpose }): open the code page
//   onNoAccount({ kind, srn, email }): PES email without an account -> sign-up
//   onRegister(), onRegisterFaculty(): sign-up links
//   onHome(), onEmergency(): passed to the layout
function Login({ onLoggedIn, onNeedsCode, onNoAccount, onRegister, onRegisterFaculty, onHome, onEmergency }) {
  const [mode, setMode] = useState("code");          // "code" or "password"
  const [email, setEmail] = useState("");
  const [loginValue, setLoginValue] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const cleanEmail = email.trim().toLowerCase();
  const emailKind = STUDENT_EMAIL.test(cleanEmail) ? "Student" : FACULTY_EMAIL.test(cleanEmail) ? "PES faculty" : "";

  // sendCode: asks the backend to email a login code, then opens the code page.
  async function sendCode(event) {
    event.preventDefault();
    setError("");
    if (!emailKind) {
      return setError("Use your PES email: <SRN>@stu.pes.edu (students) or name@pes.edu (faculty).");
    }
    setBusy(true);
    try {
      const data = await requestLoginCode(cleanEmail);
      onNeedsCode({ login: data.email, email: data.email, demoMode: data.demo_mode, purpose: "login" });
    } catch (err) {
      if (err.detail?.code === "no_account") onNoAccount(err.detail);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // passwordLogin: the backup way (and the demo accounts).
  async function passwordLogin(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await login(loginValue, password);
      onLoggedIn(data.user);
    } catch (err) {
      if (err.detail?.code === "not_verified") {
        onNeedsCode({ login: err.detail.login, email: err.detail.email, purpose: "signup" });
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  // fillDemo: fills in a demo account (switches to password mode).
  function fillDemo(id, demoPassword) {
    setMode("password");
    setError("");
    setLoginValue(id);
    setPassword(demoPassword);
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle={mode === "code"
        ? "Log in with your PES email. We'll send a 6-digit code to your Outlook inbox."
        : "Log in with your SRN or PES email and your SettleIn password."}
      onHome={onHome}
      onEmergency={onEmergency}
    >
      <div className="mode-switch">
        <button className={mode === "code" ? "active" : ""} onClick={() => { setMode("code"); setError(""); }}>
          ✉️ Email me a code
        </button>
        <button className={mode === "password" ? "active" : ""} onClick={() => { setMode("password"); setError(""); }}>
          🔑 Use password
        </button>
      </div>

      {mode === "code" ? (
        <form onSubmit={sendCode} className="auth-form">
          <label>
            PES email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="pes1ug26cs000@stu.pes.edu  or  name@pes.edu"
              autoComplete="email"
              required
            />
          </label>
          {emailKind && <div className="badges"><span className={`badge ${emailKind === "Student" ? "fresher" : "senior"}`}>{emailKind} email ✓</span></div>}
          {error && <p className="auth-error">{error}</p>}
          <button className="auth-submit" disabled={busy}>
            {busy ? "Sending code…" : "Email me a 6-digit code"}
          </button>
          <p className="password-note">🔒 We never ask for your PES password. The code works once and expires in 10 minutes.</p>
        </form>
      ) : (
        <form onSubmit={passwordLogin} className="auth-form">
          <label>
            SRN or PES email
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
      )}

      <p className="auth-switch">
        New to SettleIn? <button onClick={onRegister}>Create an account</button>
        {" · "}
        <button onClick={onRegisterFaculty}>PES faculty sign-up</button>
      </p>

      <div className="demo-box">
        <strong>Demo accounts</strong>
        <button onClick={() => fillDemo("PES1UG26CS999", "demo1234")}>Priya · Fresher</button>
        <button onClick={() => fillDemo("PES1UG24CS101", "senior1234")}>Anjali · Senior</button>
        <button onClick={() => fillDemo("anitharao@pes.edu", "faculty1234")}>Dr. Anitha · Faculty</button>
      </div>
    </AuthLayout>
  );
}

export default Login;
