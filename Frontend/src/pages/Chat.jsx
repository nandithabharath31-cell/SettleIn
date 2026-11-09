// Chat.jsx: buddy chat inside the app (prototype screen 13).
// Only the fresher and senior of an accepted request can read it (checked by
// the backend). New messages are fetched every 3 seconds ("polling").
// Phone numbers, links and UPI IDs are blocked. Report & close ends the chat.

import { useEffect, useRef, useState } from "react";
import { getMessages, reportBuddy, sendMessage } from "../api";

function Chat({ params, navigate }) {
  const requestId = params.requestId;
  const [other, setOther] = useState(null);
  const [kind, setKind] = useState("mentor");   // "mentor" (with a senior) or "peer" (batchmates)
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const lastId = useRef(0);
  const bottom = useRef(null);

  // Load messages now, then every 3 seconds ask only for ones newer than lastId.
  useEffect(() => {
    let alive = true;
    async function poll() {
      try {
        const data = await getMessages(requestId, lastId.current);
        if (!alive) return;
        setOther(data.other);
        setKind(data.kind ?? "mentor");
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
    // Stop polling when the page closes.
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [requestId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setError("");
    try {
      const msg = await sendMessage(requestId, text);
      lastId.current = msg.id;
      setMessages((m) => [...m, msg]);
      setText("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function report() {
    const reason = window.prompt("Tell us what happened (this closes the chat):");
    if (reason === null) return;
    await reportBuddy(requestId, reason);
    navigate("Hometown Buddy");
  }

  if (!requestId) return <p className="error">No chat selected.</p>;

  return (
    <div className="card chat-card calm-chat">
      <div className="chat-head">
        <button className="btn small" onClick={() => navigate("Hometown Buddy")}>←</button>
        <div className="avatar small">{other?.name?.[0] ?? "…"}</div>
        <div>
          <strong>{other?.name ?? "Loading…"}</strong>
          <p className="muted small">{other ? `${kind === "peer" ? "Batchmate · Fresher" : other.role === "senior" ? "Senior" : "Fresher"} · ${other.home_state}` : ""}</p>
        </div>
        <button className="btn small danger" onClick={report} style={{ marginLeft: "auto" }}>⚑ Report & close</button>
      </div>
      <p className="notice small">🔒 Chat stays in SettleIn. Never share phone numbers or UPI IDs. Feeling unsafe? Use the 🚨 SOS button.</p>
      <div className="chat-scroll">
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.mine ? "me" : "bot"}`}>
            {m.body}
            <small>{new Date(m.sent_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      {error && <p className="error">{error}</p>}
      <form className="ask-box" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" maxLength={1000} />
        <button className="btn primary">Send</button>
      </form>
    </div>
  );
}

export default Chat;
