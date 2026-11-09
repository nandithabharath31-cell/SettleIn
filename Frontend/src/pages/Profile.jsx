// Profile.jsx: "My details" (open it by clicking your name in the top bar).
//   Students: name, where you stay (hostel / PG / day scholar), the area you travel
//             from (day scholars), home state, languages, Hometown Buddy opt-in.
//   Faculty:  name, department, subjects you teach.
// SRN, email, role, year and branch can't be changed: they come from the PES email/SRN.
// Saving calls PUT /api/me; the 7-day plan and buddy matches update to match.

import { useState } from "react";
import { updateMe } from "../api";
import { yearLabel } from "../pes";
import { STATES, STAY_OPTIONS } from "../profileOptions";

// Profile
// Props:
//   user: the logged-in person
//   onSaved(user): called with the updated profile after saving
function Profile({ user, onSaved }) {
  const faculty = user.role === "faculty";
  const [form, setForm] = useState({
    name: user.name,
    stay: user.stay || "hostel",
    commute_area: user.commute_area || "",
    home_state: user.home_state || "",
    languages: user.languages || "",
    buddy_opt_in: user.buddy_opt_in,
    department: user.department || "",
    subjects: user.subjects || "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm({ ...form, [field]: value });
    setMessage("");
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const saved = await updateMe(form);
      onSaved(saved);
      setMessage("Saved ✓ Your plan and buddy matches are updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <p className="kicker">My details</p>
        <h1>{user.name}</h1>
        <p>
          {faculty
            ? `PES faculty · ${user.email}`
            : `${user.role === "senior" ? `Senior · ${yearLabel(user.year_of_study)}` : "Fresher"} · ${user.branch} · ${user.srn}`}
        </p>
      </div>

      <form className="card form narrow" onSubmit={save}>
        <label>
          Your name
          <input value={form.name} onChange={(e) => update("name", e.target.value)} required minLength={2} maxLength={80} />
        </label>

        {faculty ? (
          <>
            <label>
              Department
              <input value={form.department} onChange={(e) => update("department", e.target.value)} maxLength={80} />
            </label>
            <label>
              Subjects you teach (comma-separated)
              <input value={form.subjects} onChange={(e) => update("subjects", e.target.value)} maxLength={200} />
            </label>
          </>
        ) : (
          <>
            <p className="form-section">Where do you stay?</p>
            <div className="choice-row">
              {STAY_OPTIONS.map(([value, label]) => (
                <button type="button" key={value} className={form.stay === value ? "choice active" : "choice"} onClick={() => update("stay", value)}>
                  {label}
                </button>
              ))}
            </div>
            {form.stay === "day" && (
              <label>
                Area you travel from (optional)
                <input value={form.commute_area} onChange={(e) => update("commute_area", e.target.value)}
                  placeholder="e.g. Jayanagar" maxLength={60} />
                <small className="muted">Only the area name is shown, to find travel buddies. Never your address.</small>
              </label>
            )}
            <label>
              Home state
              <select value={form.home_state} onChange={(e) => update("home_state", e.target.value)}>
                <option value="">Choose…</option>
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>
              Languages you speak
              <input value={form.languages} onChange={(e) => update("languages", e.target.value)} placeholder="Malayalam, English" />
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={form.buddy_opt_in} onChange={(e) => update("buddy_opt_in", e.target.checked)} />
              Show me in Hometown Buddy
            </label>
          </>
        )}

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save my details"}</button>
        <p className="muted small">SRN, email, role and branch come from your PES email and can't be changed here.</p>
      </form>
    </>
  );
}

export default Profile;
