// Tips.jsx: Senior Tips for everyone (prototype screen 11).
// Shows verified tips with a "Verified" or "May be outdated" badge, the senior's
// name and year, and a Report button (3 reports hide a tip).
// Also exports TipCard, reused by the Contribute page.

import { useState } from "react";
import { getTips, reportTip } from "../api";
import { useLoad } from "../useLoad";

const BADGES = {
  verified: "✓ Verified",
  may_be_outdated: "May be outdated",
  unverified: "Waiting for 3 seniors",
  hidden: "Hidden after reports",
};

// TipCard: one tip. "children" are extra buttons (vote, edit) added by the parent.
export function TipCard({ tip, navigate, onReport, children }) {
  return (
    <div className="card tip-card">
      <div className="tip-top">
        <span className={`badge ${tip.badge}`}>{BADGES[tip.badge] ?? tip.badge}</span>
        <span className="badge">{tip.category}</span>
        {tip.status !== "verified" && <span className="muted small">{tip.verified_by}/3 confirmed</span>}
      </div>
      <h3>{tip.title}</h3>
      <p>{tip.body}</p>
      <p className="muted small">— {tip.author}</p>
      <div className="row">
        {tip.place && navigate && (
          <button className="btn small" onClick={() => navigate("Student Map", { placeId: tip.place.id })}>
            📍 {tip.place.name}
          </button>
        )}
        {children}
        {onReport && !tip.is_mine && (
          <button className="btn small" onClick={() => onReport(tip)}>⚑ Report</button>
        )}
      </div>
    </div>
  );
}

function Tips({ user, navigate }) {
  const [category, setCategory] = useState("");
  const { data, error, reload } = useLoad(() => getTips(category), [category]);
  const [message, setMessage] = useState("");

  async function report(tip) {
    if (!window.confirm(`Report "${tip.title}" as wrong or harmful?`)) return;
    try {
      const r = await reportTip(tip.id, "Reported from Senior Tips");
      setMessage(r.hidden ? "Thanks. That tip is now hidden for review." : "Thanks, your report was recorded.");
      reload();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <>
      <div className="page-head">
        <p className="kicker">Belong · Senior Tips</p>
        <h1>What seniors wish they knew.</h1>
        <p>Every tip here was confirmed by 3 other seniors. Student experience, not official advice.</p>
      </div>

      <div className="row" style={{ marginBottom: 14 }}>
        <div className="chips">
          <button className={`chip ${category === "" ? "active" : ""}`} onClick={() => setCategory("")}>All</button>
          {data?.categories.map((c) => (
            <button key={c} className={`chip ${category === c ? "active" : ""}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        {user.role === "senior" && (
          <button className="btn primary" onClick={() => navigate("Contribute", { tab: "add" })}>✍️ Add a tip</button>
        )}
      </div>

      {message && <p className="notice">{message}</p>}
      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}
      {data && data.tips.length === 0 && <p className="empty">No verified tips in this category yet.</p>}
      <div className="grid two">
        {data?.tips.map((t) => <TipCard key={t.id} tip={t} navigate={navigate} onReport={report} />)}
      </div>
    </>
  );
}

export default Tips;
