// Register.jsx: create an account (prototype screens 02 + 04, onboarding included).
// The student types their SRN; we show their role, year and branch as
// badges straight away and fill in their PES email. After "Send code", the
// backend emails a 6-digit code and we move to the Verify page.

import { useState } from "react";
import { register } from "../api";
import { parseSrn, yearLabel } from "../pes";
import AuthLayout from "./AuthLayout";
import { STATES, STAY_OPTIONS } from "../profileOptions";

// Register
// Props:
//   onCodeSent({ login, email, demoMode }): called once the code has been sent
//   initialSrn: SRN to fill in (when coming from "Email me a code" with a new email)
//   onLogin(): go to the Login page
//   onHome(), onEmergency(): passed to the layout
function Register({ initialSrn = "", onCodeSent, onLogin, onHome, onEmergency }) {
  // One state object for the whole form; update() changes one field of it.
  const [form, setForm] = useState({
    name: "",
    srn: initialSrn,
    password: "",
    stay: "hostel",
    commute_area: "",
    home_state: "",
    languages: "",
    buddy_opt_in: true,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    // ...form copies every old field, then [field]: value replaces one of them.
    setForm({ ...form, [field]: value });
  }

  // Worked out fresh on every redraw from what's typed (no extra state needed).
  const srnInfo = parseSrn(form.srn);
  const passwordChecks = [
    { label: "8+ characters", ok: form.password.length >= 8 },
    { label: "a letter", ok: /[A-Za-z]/.test(form.password) },
    { label: "a number", ok: /\d/.test(form.password) },
  ];

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!srnInfo.ok) return setError(srnInfo.error);
    if (passwordChecks.some((check) => !check.ok)) {
      return setError("Password needs 8+ characters with a letter and a number");
    }
    setBusy(true);
    try {
      const data = await register(form);
      onCodeSent({ login: srnInfo.srn, email: data.email, demoMode: data.demo_mode });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Use your PES SRN and create a new password for SettleIn. We'll send a code to your PES Outlook inbox."
      onHome={onHome}
      onEmergency={onEmergency}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Your name
          <input value={form.name} onChange={(e) => update("name", e.target.value)} required />
        </label>

        <label>
          SRN
          <input
            value={form.srn}
            onChange={(e) => update("srn", e.target.value.toUpperCase())}
            placeholder="PES1UG26CS000"
            required
          />
        </label>

        {/* Badges appear as soon as the SRN is valid */}
        {form.srn.length >= 13 &&
          (srnInfo.ok ? (
            <div className="srn-info">
              <div className="badges">
                <span className={`badge ${srnInfo.role}`}>
                  {srnInfo.role === "fresher" ? "Fresher" : "Senior"}
                </span>
                <span className="badge">{yearLabel(srnInfo.year)}</span>
                <span className="badge">{srnInfo.branch}</span>
                <span className="badge">{srnInfo.campus}</span>
              </div>
              <small>
                PES email: <strong>{srnInfo.email}</strong>
              </small>
            </div>
          ) : (
            <p className="auth-error">{srnInfo.error}</p>
          ))}

        <label>
          Create a SettleIn password
          <input
            type="password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            autoComplete="new-password"
            required
          />
        </label>
        <div className="password-checks">
          {passwordChecks.map((check) => (
            <span key={check.label} className={check.ok ? "ok" : ""}>
              {check.ok ? "✓" : "○"} {check.label}
            </span>
          ))}
        </div>
        <p className="password-note">
          🔒 Make a new password just for SettleIn. Never use your PES password here.
        </p>

        <p className="form-section">Tell us about you</p>

        <div className="choice-row">
          {STAY_OPTIONS.map(([stay, label]) => (
            <button
              type="button"
              key={stay}
              className={form.stay === stay ? "choice active" : "choice"}
              onClick={() => update("stay", stay)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="muted small" style={{ margin: "-4px 0 0" }}>
          Day scholar = you live at home or with family and travel to campus.
        </p>
        {form.stay === "day" && (
          <label>
            Area you travel from (optional)
            <input
              value={form.commute_area}
              onChange={(e) => update("commute_area", e.target.value)}
              placeholder="e.g. Jayanagar"
              maxLength={60}
            />
          </label>
        )}

        <label>
          Home state
          <select
            value={form.home_state}
            onChange={(e) => update("home_state", e.target.value)}
            required
          >
            <option value="">Choose…</option>
            {STATES.map((state) => (
              <option key={state}>{state}</option>
            ))}
          </select>
        </label>

        <label>
          Languages you speak
          <input
            value={form.languages}
            onChange={(e) => update("languages", e.target.value)}
            placeholder="Malayalam, English"
          />
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.buddy_opt_in}
            onChange={(e) => update("buddy_opt_in", e.target.checked)}
          />
          Show me in Hometown Buddy (you can change this later)
        </label>

        {error && <p className="auth-error">{error}</p>}

        <button className="auth-submit" disabled={busy}>
          {busy ? "Sending code…" : "Send code to my PES email"}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <button onClick={onLogin}>Log in</button>
      </p>
    </AuthLayout>
  );
}

export default Register;
