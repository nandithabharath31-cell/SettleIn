// RegisterFaculty.jsx: sign-up for PES faculty (mystery feature, D-30).
// Staff use their official email: their name without spaces + @pes.edu
// (e.g. anitharao@pes.edu). A 6-digit code goes to that inbox; after it,
// they can post Class tips: how to take their class (textbooks, notebooks...).

import { useState } from "react";
import { registerFaculty } from "../api";
import AuthLayout from "./AuthLayout";

const FACULTY_EMAIL = /^[a-z]+(\.[a-z]+)*@pes\.edu$/;

// RegisterFaculty
// Props:
//   onCodeSent({ login, email, demoMode }): called once the code has been sent
//   initialEmail: staff email to fill in (from "Email me a code" with a new email)
//   onLogin(): go to the Login page
//   onHome(), onEmergency(): passed to the layout
function RegisterFaculty({ initialEmail = "", onCodeSent, onLogin, onHome, onEmergency }) {
  const [form, setForm] = useState({ name: "", email: initialEmail, password: "", department: "", subjects: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  const email = form.email.trim().toLowerCase();
  const emailOk = FACULTY_EMAIL.test(email);
  const passwordOk = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (email.endsWith("@stu.pes.edu")) return setError("That's a student email. Students sign up with their SRN.");
    if (!emailOk) return setError("Use your official PES staff email, like anitharao@pes.edu");
    if (!passwordOk) return setError("Password needs 8+ characters with a letter and a number");
    setBusy(true);
    try {
      const data = await registerFaculty({ ...form, email });
      onCodeSent({ login: data.email, email: data.email, demoMode: data.demo_mode });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Faculty sign-up"
      subtitle="Share how to take your class: textbooks, notebooks, how to prepare. Use your official PES staff email."
      onHome={onHome}
      onEmergency={onEmergency}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Your name
          <input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Dr. Anitha Rao" required />
        </label>

        <label>
          Official PES email
          <input
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="anitharao@pes.edu"
            autoComplete="username"
            required
          />
        </label>
        {email.includes("@") && (
          emailOk
            ? <div className="badges"><span className="badge senior">👩‍🏫 PES faculty</span></div>
            : <p className="auth-error">Staff emails are your name (no spaces) + @pes.edu</p>
        )}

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
        <p className="password-note">
          🔒 Make a new password just for SettleIn. Never use your PES password here.
        </p>

        <label>
          Department
          <input value={form.department} onChange={(e) => update("department", e.target.value)} placeholder="Mechanical Engineering" required />
        </label>

        <label>
          Subjects you teach (comma-separated)
          <input value={form.subjects} onChange={(e) => update("subjects", e.target.value)} placeholder="Engineering Mechanics" required />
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

export default RegisterFaculty;
