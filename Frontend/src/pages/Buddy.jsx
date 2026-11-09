// Buddy.jsx: Hometown Buddy (prototype screens 12 and 21, extended by D-34).
//   Fresher tabs:
//     🎓 Seniors            - mentors; "Say hi", the senior accepts, then a private chat
//     🤝 Freshers like you  - batchmates; either can say hi, the other accepts, then chat
//     🏠 <State> room       - a group chat for students from your home state
//   Senior tabs: 📥 Requests (accept/decline, no limit - D-33) and 🏠 <State> room.
// Filters (state, language, branch, hostel/PG) work instantly in the browser.
// No phone numbers, SRNs or emails are ever shown.

import { useEffect, useRef, useState } from "react";
import { getBuddies, getChats, getRoom, postRoomMessage, reportRoomMessage, respondRequest, sayHi } from "../api";
import { yearLabel } from "../pes";
import { useLoad } from "../useLoad";
import Skeleton from "../Skeleton";

const SAFETY = ["Opt-in only", "Accept before chatting", "In-app chat, no numbers", "Report & block"];

// Soft avatar colours (picked from the name, so each person keeps the same one).
const AVATAR_TONES = ["#e8eefc", "#fde9d9", "#e3f4ea", "#f3e8fb", "#fdf3d6", "#e2f2f7"];
function tone(name) {
  let n = 0;
  for (const ch of name) n += ch.charCodeAt(0);
  return AVATAR_TONES[n % AVATAR_TONES.length];
}

// Small icons for the "why you match" chips.
function reasonIcon(reason) {
  if (reason.startsWith("Also from")) return "🏠";
  if (reason.startsWith("Speaks")) return "🗣️";
  if (reason.startsWith("Also travels") || reason.startsWith("Also a day")) return "🚌";
  return "🎓";
}

// PersonCard: name, year, branch, home state, languages and why they match.
function PersonCard({ p, children }) {
  return (
    <div className="card person">
      <div className="avatar soft" style={{ background: tone(p.name) }}>{p.name[0]}</div>
      <div className="person-body">
        <strong>{p.name}</strong>
        <p className="person-meta">
          {p.role === "senior" ? `Senior · ${yearLabel(p.year_of_study)}` : "Fresher"} · {p.branch}
          {p.stay && ` · ${{ pg: "PG", day: "Day scholar", hostel: "Hostel" }[p.stay] ?? ""}`}
          {p.commute_area && ` · from ${p.commute_area}`}
        </p>
        <p className="person-meta">🏠 {p.home_state || "—"} · 🗣️ {p.languages || "—"}</p>
        {p.guiding > 0 && (
          <p className="person-meta">💛 Guiding {p.guiding} fresher{p.guiding === 1 ? "" : "s"}</p>
        )}
        {p.reasons?.length > 0 && (
          <div className="match-chips">
            {p.reasons.map((r) => <span key={r}>{reasonIcon(r)} {r}</span>)}
          </div>
        )}
      </div>
      <div className="person-actions">{children}</div>
    </div>
  );
}

// Filters: state, language, branch and hostel/PG. Changes apply instantly.
function Filters({ options, filters, setFilters, count }) {
  const set = (field, value) => setFilters({ ...filters, [field]: value });
  return (
    <div className="buddy-filters">
      <span className="filter-label">Filter</span>
      <select value={filters.state} onChange={(e) => set("state", e.target.value)} aria-label="Home state">
        <option value="">🏠 All states</option>
        {options.states.map((s) => <option key={s} value={s}>🏠 {s}</option>)}
      </select>
      <select value={filters.language} onChange={(e) => set("language", e.target.value)} aria-label="Language">
        <option value="">🗣️ Any language</option>
        {options.languages.map((l) => <option key={l} value={l}>🗣️ {l}</option>)}
      </select>
      <select value={filters.branch} onChange={(e) => set("branch", e.target.value)} aria-label="Branch">
        <option value="">🎓 Any branch</option>
        {options.branches.map((b) => <option key={b} value={b}>🎓 {b}</option>)}
      </select>
      <div className="sort-switch">
        {[["", "All"], ["hostel", "Hostel"], ["pg", "PG"], ["day", "Day scholar"]].map(([value, label]) => (
          <button key={value} className={filters.stay === value ? "active" : ""} onClick={() => set("stay", value)}>{label}</button>
        ))}
      </div>
      <span className="filter-count">{count} {count === 1 ? "person" : "people"}</span>
    </div>
  );
}

// applyFilters: keeps only the people matching every chosen filter.
function applyFilters(list, f) {
  return list.filter((p) =>
    (!f.state || p.home_state === f.state) &&
    (!f.language || p.languages.toLowerCase().split(",").map((x) => x.trim()).includes(f.language.toLowerCase())) &&
    (!f.branch || p.branch === f.branch) &&
    (!f.stay || p.stay === f.stay));
}

// Room: the hometown group chat. Loads the latest messages, then asks for new
// ones every 3 seconds while the tab is open.
function Room() {
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const lastId = useRef(0);
  const bottom = useRef(null);

  useEffect(() => {
    let alive = true;
    async function poll() {
      try {
        const data = await getRoom(lastId.current);
        if (!alive) return;
        setRoom(data.room);
        if (data.messages.length) {
          lastId.current = data.messages[data.messages.length - 1].id;
          setMessages((m) => [...m, ...data.messages]);
        }
      } catch (err) {
        if (alive) setError(err.message);
      }
    }
    poll();
    const timer = setInterval(poll, 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setError("");
    try {
      const msg = await postRoomMessage(text);
      lastId.current = Math.max(lastId.current, msg.id);
      setMessages((m) => [...m, msg]);
      setText("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function report(m) {
    if (!window.confirm(`Report this message from ${m.sender}? 3 reports hide it.`)) return;
    try {
      const r = await reportRoomMessage(m.id);
      if (r.hidden) setMessages((list) => list.filter((x) => x.id !== m.id));
      setError("Thanks, your report was recorded.");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!room && !error) return <Skeleton cards={2} />;

  return (
    <div className="card chat-card room calm-chat">
      <div className="room-head">
        <span className="room-icon">🏠</span>
        <div>
          <strong>{room?.name ?? "Hometown room"}</strong>
          <p className="muted small">{room ? `${room.members} students from ${room.state} · freshers and seniors` : ""}</p>
        </div>
      </div>
      <p className="notice small">🔒 Only students from your home state can see this room. Be kind, no phone numbers, links or UPI IDs. ⚑ reports hide bad messages.</p>
      <div className="chat-scroll">
        {messages.length === 0 && <p className="empty">No messages yet. Say hello to your hometown! 👋</p>}
        {messages.map((m) => (
          <div key={m.id} className={`room-msg ${m.mine ? "mine" : ""}`}>
            {!m.mine && (
              <span className="room-sender">
                {m.sender} <em>{m.role}{m.branch && ` · ${m.branch}`}</em>
              </span>
            )}
            <div className={`bubble ${m.mine ? "me" : "bot"}`}>
              {m.body}
              <small>
                {new Date(m.sent_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {!m.mine && <button className="room-report" onClick={() => report(m)} title="Report">⚑</button>}
              </small>
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      {error && <p className="notice small">{error}</p>}
      <form className="ask-box" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message the ${room?.state ?? "hometown"} room…`} maxLength={1000} />
        <button className="btn primary">Send</button>
      </form>
    </div>
  );
}

function Buddy({ user, params, navigate }) {
  const { data, error, reload } = useLoad(getBuddies, [], "buddies");
  const { data: chats, reload: reloadChats } = useLoad(getChats, [], "chats");
  const [tab, setTab] = useState(params.tab ?? (user.role === "senior" ? "requests" : "seniors"));
  const [filters, setFilters] = useState({ state: user.home_state || "", language: "", branch: "", stay: "" });
  const [message, setMessage] = useState("");

  async function act(fn) {
    setMessage("");
    try {
      await fn();
      reload();
      reloadChats();   // an accepted request becomes a chat straight away
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!data) return <Skeleton />;

  const stateName = user.home_state || "Hometown";
  const tabs = data.role === "fresher"
    ? [["seniors", "🎓 Seniors"], ["freshers", `🤝 Freshers like you${data.incoming.length ? ` (${data.incoming.length})` : ""}`], ["room", `🏠 ${stateName} room`]]
    : [["requests", `📥 Requests${data.pending.length ? ` (${data.pending.length})` : ""}`], ["room", `🏠 ${stateName} room`]];

  // The action button on a person's card, depending on the request between us.
  function action(p) {
    const r = p.request;
    if (r?.status === "accepted") {
      return <button className="btn dark small" onClick={() => navigate("Chat", { requestId: r.id })}>💬 Chat</button>;
    }
    if (r?.status === "pending" && r.direction === "received") {
      return (
        <>
          <button className="btn dark small" onClick={() => act(() => respondRequest(r.id, "accept"))}>Accept</button>
          <button className="btn-ghost" onClick={() => act(() => respondRequest(r.id, "decline"))}>Decline</button>
        </>
      );
    }
    if (r) {
      return <span className={`badge ${r.status}`}>{r.status === "pending" ? "Request sent" : r.status}</span>;
    }
    return <button className="btn-hi" onClick={() => act(() => sayHi(p.id))}>👋 Say hi</button>;
  }

  // Batchmates who said hi to me are shown in their own box above, not again in the list.
  const waiting = new Set(data.role === "fresher" ? data.incoming.map((p) => p.id) : []);
  const list = data.role === "fresher"
    ? applyFilters(tab === "freshers" ? data.freshers.filter((p) => !waiting.has(p.id)) : data.seniors, filters)
    : [];
  const filtered = filters.state || filters.language || filters.branch || filters.stay;

  // "Your chats" panel: on the right on desktop, above the list on phones.
  const chatPanel = chats && chats.length > 0 && (
    <aside className="card chats-panel">
      <p className="kicker">Your chats</p>
      {chats.map((c) => (
        <button key={c.request_id} className="chat-row" onClick={() => navigate("Chat", { requestId: c.request_id })}>
          <span className="avatar small soft" style={{ background: tone(c.other.name) }}>{c.other.name[0]}</span>
          <span className="chat-row-text">
            <strong>{c.other.name}</strong>{" "}
            <span className="chat-kind">{c.kind === "peer" ? "Batchmate" : c.other.role === "senior" ? "Senior" : "Fresher"}</span>
            <span className="chat-last">{c.last || "Say hello 👋"}</span>
          </span>
          <span className="chat-open">›</span>
        </button>
      ))}
    </aside>
  );

  return (
    <div className="buddy-page">
      <div className="page-head">
        <p className="kicker">Belong · Hometown Buddy</p>
        <h1>{user.role === "senior" ? "Freshers who'd like your help." : "Find your people."}</h1>
        <p>
          {user.role === "senior"
            ? "Freshers from your home state say hi. Accept everyone you'd like to help, and chat in your hometown room."
            : "Seniors who've been there, batchmates from your home state, and a room for everyone from home."}
        </p>
      </div>

      <div className="tabs">
        {tabs.map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? "active" : ""}`} onClick={() => { setTab(key); setMessage(""); }}>{label}</button>
        ))}
      </div>

      {message && <p className="error">{message}</p>}

      {tab === "room" ? (
        <Room />
      ) : (
        <div className={`buddy-layout ${chatPanel ? "" : "no-side"}`}>
          {chatPanel}
          <div className="buddy-main">
            {data.role === "fresher" && (
              <>
                {tab === "freshers" && data.incoming.length > 0 && (
                  <div className="card incoming">
                    <p className="kicker">Batchmates who said hi to you</p>
                    <div className="stack">
                      {data.incoming.map((p) => <PersonCard key={p.id} p={p}>{action(p)}</PersonCard>)}
                    </div>
                  </div>
                )}
                <Filters options={data.options} filters={filters} setFilters={setFilters} count={list.length} />
                {list.length === 0 ? (
                  <div className="empty">
                    No one matches these filters yet.{" "}
                    {filtered && <button className="link-button" onClick={() => setFilters({ state: "", language: "", branch: "", stay: "" })}>Show everyone</button>}
                  </div>
                ) : (
                  <div className="people-grid">
                    {list.map((p) => <PersonCard key={p.id} p={p}>{action(p)}</PersonCard>)}
                  </div>
                )}
              </>
            )}

            {data.role === "senior" && (
              <div className="stack">
                <div>
                  <p className="kicker">Requests ({data.pending.length})</p>
                  {data.pending.length === 0 && <p className="empty">No new requests.</p>}
                  <div className="people-grid">
                    {data.pending.map((r) => (
                      <PersonCard key={r.request_id} p={r}>
                        <button className="btn dark small" onClick={() => act(() => respondRequest(r.request_id, "accept"))}>Accept</button>
                        <button className="btn-ghost" onClick={() => act(() => respondRequest(r.request_id, "decline"))}>Decline</button>
                      </PersonCard>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="kicker">My freshers ({data.accepted.length})</p>
                  {data.accepted.length === 0 && <p className="empty">None yet.</p>}
                  <div className="people-grid">
                    {data.accepted.map((r) => (
                      <PersonCard key={r.request_id} p={r}>
                        <button className="btn dark small" onClick={() => navigate("Chat", { requestId: r.request_id })}>💬 Chat</button>
                      </PersonCard>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <p className="safety-line">
              🔒 {SAFETY.join(" · ")} ·{" "}
              <button className="link-button" onClick={() => navigate("Emergency Card")}>Anti-ragging helpline</button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Buddy;
