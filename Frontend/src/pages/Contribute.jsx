// Contribute.jsx: the seniors-only tab (prototype screens 16–20).
//   Help verify: True / Not true / Outdated on other seniors' tips (3 True = Verified)
//   Add tip:     title, category, the tip (max 200 characters) and its place on the map
//   My tips:     status of my tips; editing one resets its votes
// Questions nobody answered yet arrive here as params.question ("Answer with a tip").

import { useState } from "react";
import { addTip, editTip, getMyTips, getPlaces, getTipsToVerify, voteTip } from "../api";
import { useLoad } from "../useLoad";
import Skeleton from "../Skeleton";
import { TipCard } from "./Tips";

// Same list as TIP_CATEGORIES in Backend/app/content_routes.py.
const TIP_CATEGORIES = ["Food", "Print", "SIM", "Banking", "Transport", "Hostel", "Health", "College", "Laundry", "Shopping", "Other"];

// TipForm: add or edit a tip. "initial" fills the fields when editing.
function TipForm({ initial, onSaved, submitLabel }) {
  const { data: places } = useLoad(getPlaces, [], "places");
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = { ...form, place_id: form.place_id ? Number(form.place_id) : null };
      await (form.id ? editTip(form.id, body) : addTip(body));
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Title
        <input value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="Closest xerox to the gate" required maxLength={120} />
      </label>
      <label>
        Category
        <select value={form.category} onChange={(e) => update("category", e.target.value)} required>
          <option value="">Choose…</option>
          {TIP_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>
        Your tip ({form.body.length}/200)
        <textarea value={form.body} onChange={(e) => update("body", e.target.value)} maxLength={200} required
          placeholder="What, where, when. No phone numbers, links or UPI IDs." />
      </label>
      <label>
        Where is this? (optional: pick a place on the map)
        <select value={form.place_id ?? ""} onChange={(e) => update("place_id", e.target.value)}>
          <option value="">Not a specific place</option>
          {places?.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.category})</option>)}
        </select>
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
      <p className="muted small">New and edited tips start as “Waiting for 3 seniors”. Ask SettleIn only uses them once verified.</p>
    </form>
  );
}

// Verify: the Help verify list.
function Verify({ navigate }) {
  const { data, error, reload } = useLoad(getTipsToVerify, [], "toVerify");
  const [message, setMessage] = useState("");

  async function vote(tip, value) {
    try {
      const r = await voteTip(tip.id, value);
      setMessage(r.status === "verified" ? `🎉 “${tip.title}” is now Verified and Ask SettleIn can use it.` : "Thanks, your vote is in.");
      reload();
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!data) return <Skeleton />;
  return (
    <>
      {message && <p className="success">{message}</p>}
      {data.length === 0 && <p className="empty">Nothing waiting. Thank you! 🙌</p>}
      <div className="grid two">
        {data.map((t) => (
          <TipCard key={t.id} tip={t} navigate={navigate}>
            {[["true", "✓ True"], ["not_true", "✗ Not true"], ["outdated", "⏳ Outdated"]].map(([value, label]) => (
              <button key={value} className={`btn small ${t.my_vote === value ? "dark" : ""}`} onClick={() => vote(t, value)}>
                {label}
              </button>
            ))}
          </TipCard>
        ))}
      </div>
    </>
  );
}

// MyTips: my tips, with an inline edit form.
function MyTips({ navigate }) {
  const { data, error, reload } = useLoad(getMyTips, [], "myTips");
  const [editing, setEditing] = useState(null);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <Skeleton />;
  if (data.length === 0) return <p className="empty">You haven't added a tip yet.</p>;
  return (
    <div className="grid two">
      {data.map((t) =>
        editing === t.id ? (
          <div key={t.id} className="card">
            <p className="notice">Saving an edit resets the votes: 3 seniors need to confirm it again.</p>
            <TipForm
              initial={{ id: t.id, title: t.title, body: t.body, category: t.category, place_id: t.place?.id ?? "" }}
              submitLabel="Save changes"
              onSaved={() => { setEditing(null); reload(); }}
            />
          </div>
        ) : (
          <TipCard key={t.id} tip={t} navigate={navigate}>
            {t.status !== "hidden" && <button className="btn small" onClick={() => setEditing(t.id)}>✎ Edit</button>}
          </TipCard>
        )
      )}
    </div>
  );
}

function Contribute({ user, params, navigate }) {
  const [tab, setTab] = useState(params.tab ?? "verify");
  const [saved, setSaved] = useState(false);

  if (user.role !== "senior") return <p className="error">Only seniors can contribute tips.</p>;

  const tabs = [["verify", "Help verify"], ["add", "Add tip"], ["mine", "My tips"]];
  return (
    <>
      <div className="page-head">
        <p className="kicker">Seniors · Contribute</p>
        <h1>Keep SettleIn true.</h1>
        <p>A tip goes live only after 3 other seniors confirm it. Never on your own tip.</p>
      </div>
      <div className="tabs">
        {tabs.map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? "active" : ""}`} onClick={() => { setTab(key); setSaved(false); }}>
            {label}
          </button>
        ))}
      </div>

      {tab === "verify" && <Verify navigate={navigate} />}
      {tab === "mine" && <MyTips navigate={navigate} />}
      {tab === "add" && (
        <div className="card narrow">
          {params.question && <p className="notice">A fresher asked: “{params.question}”</p>}
          {saved ? (
            <>
              <p className="success">Posted! It's waiting for 3 seniors to verify it.</p>
              <button className="btn" onClick={() => setSaved(false)}>Add another</button>{" "}
              <button className="btn" onClick={() => setTab("mine")}>See my tips</button>
            </>
          ) : (
            <TipForm initial={{ title: "", body: "", category: "", place_id: "" }} submitLabel="Post tip" onSaved={() => setSaved(true)} />
          )}
        </div>
      )}
    </>
  );
}

export default Contribute;
