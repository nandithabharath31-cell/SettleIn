// ClassTips.jsx: Class tips from PES faculty (the hackathon's mystery feature, D-30).
// Faculty (signed up with their official name@pes.edu email) tell freshers how
// to take their class: which textbook to bring, keep a separate notebook,
// how to prepare for tests. Everyone can read them, filtered by subject;
// faculty also get an "Add a class tip" form and can delete their own tips.
// They need no senior votes: the verified staff email is the proof.

import { useState } from "react";
import { addClassTip, deleteClassTip, getClassTips } from "../api";
import { useLoad } from "../useLoad";
import Skeleton from "../Skeleton";

const CATEGORY_ICONS = {
  Textbooks: "📚", Notebooks: "📓", Assignments: "📝", Attendance: "🙋",
  Exams: "🧪", Labs: "🔬", Classroom: "🏫", Other: "💡",
};

// AddClassTip: the faculty-only form.
function AddClassTip({ user, categories, onSaved, question }) {
  const subjects = user.subjects.split(",").map((s) => s.trim()).filter(Boolean);
  const [form, setForm] = useState({ subject: subjects[0] ?? "", category: "Textbooks", body: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await addClassTip(form);
      setForm({ ...form, body: "" });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <p className="kicker">Add a class tip</p>
      {question && <p className="notice">A student asked: “{question}”</p>}
      <label>
        Subject
        <input list="my-subjects" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
        <datalist id="my-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
      </label>
      <label>
        Type of tip
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {categories.map((c) => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
        </select>
      </label>
      <label>
        Tip for your students ({form.body.length}/300)
        <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} maxLength={300} required
          placeholder="e.g. Bring the prescribed textbook to every class; keep a separate notebook for problems." />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "Posting…" : "Post class tip"}</button>
    </form>
  );
}

function ClassTips({ user, params }) {
  const [subject, setSubject] = useState("");
  // All class tips are loaded once; the subject chips filter them in the browser (instant).
  const { data, error, reload, loading } = useLoad(() => getClassTips(""), [], "classTips:");

  async function remove(id) {
    if (!window.confirm("Delete this class tip?")) return;
    await deleteClassTip(id);
    reload();
  }

  // Group tips by subject so each course gets its own section.
  const groups = {};
  data?.tips
    .filter((t) => subject === "" || t.subject === subject)
    .forEach((t) => (groups[t.subject] = [...(groups[t.subject] ?? []), t]));

  return (
    <>
      <div className="page-head">
        <p className="kicker">New · From your faculty</p>
        <h1>How to take each class.</h1>
        <p>Straight from PES faculty, verified by their official @pes.edu email: textbooks, notebooks, how to prepare.</p>
      </div>

      <div className="class-layout">
        <div className={loading ? "refreshing" : ""}>
          <div className="chips" style={{ marginBottom: 14 }}>
            <button className={`chip ${subject === "" ? "active" : ""}`} onClick={() => setSubject("")}>All subjects</button>
            {data?.subjects.map((s) => (
              <button key={s} className={`chip ${subject === s ? "active" : ""}`} onClick={() => setSubject(s)}>{s}</button>
            ))}
          </div>
          {error && <p className="error">{error}</p>}
          {!data && !error && <Skeleton cards={2} />}
          {data && data.tips.length === 0 && <p className="empty">No class tips yet.</p>}
          {Object.entries(groups).map(([name, tips]) => (
            <section key={name} className="subject-group">
              <h2>{name}</h2>
              <div className="stack">
                {tips.map((t) => (
                  <div key={t.id} className="card class-tip">
                    <span className="class-icon">{CATEGORY_ICONS[t.category] ?? "💡"}</span>
                    <div>
                      <span className="badge">{t.category}</span>
                      <p>{t.body}</p>
                      <p className="muted small">
                        <span className="badge faculty">👩‍🏫 PES faculty</span> {t.author} · {t.department}
                      </p>
                    </div>
                    {t.is_mine && <button className="btn small" onClick={() => remove(t.id)}>Delete</button>}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        {user.role === "faculty" && data && (
          <AddClassTip user={user} categories={data.categories} onSaved={reload} question={params.question} />
        )}
      </div>
    </>
  );
}

export default ClassTips;
