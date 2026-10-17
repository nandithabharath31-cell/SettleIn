// Buddy.jsx: Hometown Buddy (prototype screens 12 and 21).
//   Fresher: seniors who opted in, best match first (same home state,
//            shared languages, same branch); "Say hi" sends a request.
//   Senior:  requests to Accept or Decline (max 3 freshers), and my freshers.
// The chat opens only after the senior accepts. No phone numbers are shown.

import { useState } from "react";
import { getBuddies, getChats, respondRequest, sayHi } from "../api";
import { yearLabel } from "../pes";
import { useLoad } from "../useLoad";

const SAFETY = ["Opt-in only", "Seniors: max 3 freshers", "Seniors never message first", "In-app chat, no numbers", "Report & block"];

// PersonCard: name, year, branch, home state, languages and why they match.
function PersonCard({ p, children }) {
  return (
    <div className="card person">
      <div className="avatar">{p.name[0]}</div>
      <div className="person-body">
        <strong>{p.name}</strong>
        <p className="muted small">
          {p.role === "senior" ? `Senior · ${yearLabel(p.year_of_study)}` : "Fresher"} · {p.branch}
        </p>
        <p className="small">🏠 {p.home_state || "—"} · 🗣️ {p.languages || "—"}</p>
        <div className="chips">
          {p.reasons?.map((r) => <span key={r} className="chip amber small">{r}</span>)}
        </div>
      </div>
      <div className="person-actions">{children}</div>
    </div>
  );
}

function Buddy({ user, navigate }) {
  const { data, error, reload } = useLoad(getBuddies);
  const { data: chats } = useLoad(getChats);
  const [message, setMessage] = useState("");

  async function act(fn) {
    setMessage("");
    try {
      await fn();
      reload();
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="page-head">
        <p className="kicker">Belong · Hometown Buddy</p>
        <h1>{user.role === "senior" ? "Freshers who'd like your help." : "Find your people."}</h1>
        <p>
          {user.role === "senior"
            ? "Freshers from your home state say hi. You can guide up to 3."
            : `Seniors from ${user.home_state || "your home state"} who speak your language.`}
        </p>
      </div>
      <div className="chips" style={{ marginBottom: 16 }}>
        {SAFETY.map((s) => <span key={s} className="chip">{s}</span>)}
        <button className="chip amber" onClick={() => navigate("Emergency Card")}>Anti-ragging helpline</button>
      </div>
      {message && <p className="error">{message}</p>}

      {chats && chats.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <p className="kicker">Your chats</p>
          {chats.map((c) => (
            <button key={c.request_id} className="chat-row" onClick={() => navigate("Chat", { requestId: c.request_id })}>
              <span className="avatar small">{c.other.name[0]}</span>
              <span><strong>{c.other.name}</strong><br /><span className="muted small">{c.last || "Say hello 👋"}</span></span>
              <span className="chat-open">Open →</span>
            </button>
          ))}
        </div>
      )}

      {data.role === "fresher" && (
        <div className="grid two">
          {data.seniors.map((s) => (
            <PersonCard key={s.id} p={s}>
              {s.request?.status === "accepted" ? (
                <button className="btn primary" onClick={() => navigate("Chat", { requestId: s.request.id })}>Chat</button>
              ) : s.request ? (
                <span className={`badge ${s.request.status}`}>{s.request.status === "pending" ? "Request sent" : s.request.status}</span>
              ) : s.full ? (
                <span className="badge">Has 3 freshers</span>
              ) : (
                <button className="btn primary" onClick={() => act(() => sayHi(s.id))}>👋 Say hi</button>
              )}
            </PersonCard>
          ))}
        </div>
      )}

      {data.role === "senior" && (
        <div className="grid two">
          <div>
            <p className="kicker">Requests ({data.pending.length})</p>
            {data.pending.length === 0 && <p className="empty">No new requests.</p>}
            <div className="stack">
              {data.pending.map((r) => (
                <PersonCard key={r.request_id} p={r}>
                  <button className="btn primary small" onClick={() => act(() => respondRequest(r.request_id, "accept"))}>Accept</button>
                  <button className="btn small" onClick={() => act(() => respondRequest(r.request_id, "decline"))}>Decline</button>
                </PersonCard>
              ))}
            </div>
          </div>
          <div>
            <p className="kicker">My freshers ({data.accepted.length}/{data.max})</p>
            {data.accepted.length === 0 && <p className="empty">None yet.</p>}
            <div className="stack">
              {data.accepted.map((r) => (
                <PersonCard key={r.request_id} p={r}>
                  <button className="btn primary small" onClick={() => navigate("Chat", { requestId: r.request_id })}>Chat</button>
                </PersonCard>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Buddy;
