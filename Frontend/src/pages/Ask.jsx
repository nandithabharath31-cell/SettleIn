// Ask.jsx: Ask SettleIn, the AI chat (prototype screens 08 and 10).
// Answers come ONLY from verified senior tips and PES faculty class tips
// (POST /api/ask). Each answer shows its sources, "Show on map" when there's
// a place, and follow-up chips. No match -> "No verified tip yet" (no guessing).
// Emergency questions get the Emergency Card instead of an AI answer.

import { useEffect, useRef, useState } from "react";
import { ask, getSampleQuestions } from "../api";
import { useLoad } from "../useLoad";

// Answer: one bot reply with its source cards and buttons.
function Answer({ reply, onAsk, navigate }) {
  return (
    <div className={`bubble bot ${reply.mode}`}>
      <p>{reply.answer}</p>
      {reply.sources?.map((s) => (
        <div key={s.n} className={`source ${s.type}`}>
          <span className="badge">{s.type === "faculty" ? "👩‍🏫 PES faculty" : "💬 Verified senior tip"}</span>
          <strong> [{s.n}] {s.title}</strong>
          <p>{s.body}</p>
          <small>
            {s.author}
            {s.verified_by ? ` · Verified by ${s.verified_by}+ seniors` : ""}
          </small>
        </div>
      ))}
      <div className="chips">
        {reply.mode === "emergency" && (
          <button className="chip danger" onClick={() => navigate("Emergency Card")}>🚨 Open Emergency Card</button>
        )}
        {reply.map_place && (
          <button className="chip amber" onClick={() => navigate("Student Map", { placeId: reply.map_place.id })}>
            📍 Show {reply.map_place.name} on map
          </button>
        )}
        {reply.follow_ups?.filter((f) => f !== "Show on map").map((f) => (
          <button key={f} className="chip" onClick={() => onAsk(f)}>{f}</button>
        ))}
        {reply.mode === "no_answer" && (
          <button className="chip" onClick={() => navigate("Hometown Buddy")}>💛 Ask my buddy</button>
        )}
      </div>
      {reply.engine && reply.mode === "answer" && (
        <small className="muted">{reply.engine === "gemini" ? "Written by Gemini from the sources above" : "Quoted from the verified source"}</small>
      )}
    </div>
  );
}

function Ask({ user, params, navigate }) {
  const { data: samples } = useLoad(getSampleQuestions, [], "samples");
  const [messages, setMessages] = useState([]);   // [{ from: "me", text } | { from: "bot", reply }]
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const sentPrefill = useRef(false);
  const bottom = useRef(null);

  // send: shows the question, asks the backend, then shows the answer.
  async function send(question) {
    const q = question.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { from: "me", text: q }]);
    try {
      const reply = await ask(q);
      setMessages((m) => [...m, { from: "bot", reply }]);
    } catch (err) {
      setMessages((m) => [...m, { from: "bot", reply: { mode: "error", answer: err.message } }]);
    } finally {
      setBusy(false);
    }
  }

  // A question typed on Home or the 7-day plan arrives as params.question: ask it once.
  useEffect(() => {
    if (params.question && !sentPrefill.current) {
      sentPrefill.current = true;
      send(params.question);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.question]);

  // Keep the newest message in view.
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  return (
    <>
      <div className="page-head">
        <p className="kicker">Solve · Ask SettleIn</p>
        <h1>Ask anything about life near PES.</h1>
        <p>
          {user.role === "faculty"
            ? "For faculty, answers come only from class tips by PES faculty. No tip yet? It says so."
            : "Answers only from tips verified by 3 seniors, and class tips from PES faculty. No tip yet? It says so."}
        </p>
      </div>

      <div className="card chat-card">
        <div className="chat-scroll">
          {messages.length === 0 && (
            <div className="try">
              <p className="kicker">Try asking</p>
              <div className="chips">
                {(user.role === "faculty" ? [] : (samples ?? []).slice(0, 8)).map((s) => (
                  <button key={s.id} className="chip" onClick={() => send(s.question)}>{s.question}</button>
                ))}
                <button className="chip" onClick={() => send("Which textbook do I need for Engineering Mechanics?")}>
                  👩‍🏫 Which textbook for Mechanics?
                </button>
                {user.role === "faculty" && (
                  <button className="chip" onClick={() => send("Does tutorial attendance count for Engineering Mathematics?")}>
                    👩‍🏫 Does tutorial attendance count?
                  </button>
                )}
              </div>
            </div>
          )}
          {messages.map((m, i) =>
            m.from === "me"
              ? <div key={i} className="bubble me">{m.text}</div>
              : <Answer key={i} reply={m.reply} onAsk={send} navigate={navigate} />
          )}
          {busy && <div className="bubble bot typing">Checking verified tips…</div>}
          <div ref={bottom} />
        </div>

        <form className="ask-box" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything…" maxLength={500} />
          <button className="btn primary" disabled={busy}>Send</button>
        </form>
      </div>
    </>
  );
}

export default Ask;
