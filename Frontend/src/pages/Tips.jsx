// Tips.jsx: Senior Tips for everyone (prototype screen 11).
// Shows verified tips with their category, a 👍/👎 score, the senior's name and
// year, and a Report button (3 reports hide a tip). Anyone logged in can rate a
// tip 👍 helpful or 👎 not helpful (once; click again to undo) - D-32.
// Sort: Top rated (highest score first) or Newest.
// Also exports TipCard, reused by the Contribute page.

import { useState } from "react";
import { getTips, reactTip, reportTip } from "../api";
import { patchCache, useLoad } from "../useLoad";
import Skeleton from "../Skeleton";

const BADGES = {
  verified: "✓ Verified",
  may_be_outdated: "May be outdated",
  unverified: "Waiting for 3 seniors",
  hidden: "Hidden after reports",
};

// scoreLabel: +4, 0 or -1
function scoreLabel(score) {
  return score > 0 ? `+${score}` : `${score}`;
}

// TipCard: one tip.
// Props:
//   tip: one tip from the backend
//   navigate: opens the map for the tip's place
//   onReport(tip): shows the Report button when given
//   onReact(tip, "up"|"down"): shows the 👍 / 👎 buttons when given
//   children: extra buttons (verify, edit) added by the Contribute page
export function TipCard({ tip, navigate, onReport, onReact, children }) {
  const rated = Boolean(onReact);
  return (
    <div className="card tip-card">
      <div className="tip-top">
        <span className="badge category">{tip.category}</span>
        {rated ? (
          <span className={`tip-score ${tip.score > 0 ? "good" : tip.score < 0 ? "bad" : ""}`}>
            Score {scoreLabel(tip.score)}
          </span>
        ) : (
          <span className={`badge ${tip.badge}`}>{BADGES[tip.badge] ?? tip.badge}</span>
        )}
        {rated && tip.badge === "may_be_outdated" && <span className="badge may_be_outdated">May be outdated</span>}
        {tip.status !== "verified" && <span className="muted small">{tip.verified_by}/3 confirmed</span>}
      </div>
      <h3>{tip.title}</h3>
      <p className="tip-body">{tip.body}</p>
      <p className="tip-author">
        — {tip.author}
        {tip.place && navigate && (
          <button className="place-link" onClick={() => navigate("Student Map", { placeId: tip.place.id })}>
            📍 {tip.place.name}
          </button>
        )}
      </p>
      <div className="tip-actions">
        {rated && (
          <>
            <button
              className={`react ${tip.my_reaction === "up" ? "on" : ""}`}
              onClick={() => onReact(tip, "up")}
              disabled={tip.is_mine}
              title={tip.is_mine ? "You can't rate your own tip" : "Helpful"}
              aria-label={`Helpful, ${tip.helpful} so far`}
            >
              👍 <span>{tip.helpful}</span>
            </button>
            <button
              className={`react ${tip.my_reaction === "down" ? "on down" : ""}`}
              onClick={() => onReact(tip, "down")}
              disabled={tip.is_mine}
              title={tip.is_mine ? "You can't rate your own tip" : "Not helpful"}
              aria-label={`Not helpful, ${tip.not_helpful} so far`}
            >
              👎 <span>{tip.not_helpful}</span>
            </button>
          </>
        )}
        {onReport && !tip.is_mine && (
          <button className="react" onClick={() => onReport(tip)}>⚑ Report</button>
        )}
        {children}
      </div>
    </div>
  );
}

function Tips({ user, navigate }) {
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("top");
  // All verified tips are loaded once per sort order; the category chips filter them
  // right here in the browser, so switching category is instant (no server trip).
  const { data, error, reload, loading } = useLoad(() => getTips("", sort), [sort], `tips::${sort}`);
  const shown = data ? data.tips.filter((t) => category === "" || t.category === category) : [];
  const [message, setMessage] = useState("");
  // updated: tips changed by a 👍/👎 click, shown without reloading (so cards don't jump around)
  const [updated, setUpdated] = useState({});

  async function react(tip, value) {
    try {
      const fresh = await reactTip(tip.id, value);
      setUpdated((u) => ({ ...u, [tip.id]: fresh }));
      // Update the remembered lists too, so the new count survives leaving the page.
      for (const key of ["tips::top", "tips::new"]) {
        patchCache(key, (d) => ({ ...d, tips: d.tips.map((t) => (t.id === fresh.id ? fresh : t)) }));
      }
    } catch (err) {
      setMessage(err.message);
    }
  }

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

  // Changing the sort loads a fresh list from the server, so forget the local updates.
  function choose(setter, value) {
    setUpdated({});
    setter(value);
  }

  return (
    <>
      <div className="page-head">
        <p className="kicker">Belong · Senior Tips</p>
        <h1>What seniors wish they knew.</h1>
        <p>Every tip here was confirmed by 3 other seniors. 👍 the ones that helped you. Student experience, not official advice.</p>
      </div>

      <div className="tips-toolbar">
        <div className="chips">
          <button className={`chip ${category === "" ? "active" : ""}`} onClick={() => setCategory("")}>All</button>
          {data?.categories.map((c) => (
            <button key={c} className={`chip ${category === c ? "active" : ""}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        <div className="row">
          <div className="sort-switch">
            <button className={sort === "top" ? "active" : ""} onClick={() => choose(setSort, "top")}>🔥 Top rated</button>
            <button className={sort === "new" ? "active" : ""} onClick={() => choose(setSort, "new")}>🕒 Newest</button>
          </div>
          {user.role === "senior" && (
            <button className="btn primary" onClick={() => navigate("Contribute", { tab: "add" })}>✍️ Add a tip</button>
          )}
        </div>
      </div>

      {message && <p className="notice">{message}</p>}
      {error && <p className="error">{error}</p>}
      {!data && !error && <Skeleton />}
      {data && shown.length === 0 && <p className="empty">No verified tips in this category yet.</p>}
      <div className={`grid two ${loading ? "refreshing" : ""}`}>
        {shown.map((t) => (
          <TipCard key={t.id} tip={updated[t.id] ?? t} navigate={navigate} onReport={report} onReact={react} />
        ))}
      </div>
    </>
  );
}

export default Tips;
