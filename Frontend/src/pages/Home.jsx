// Home.jsx: the first page after login (prototype screens 05 fresher, 15 senior).
//   Fresher: next 7-day task, Ask box, buddy status, quick links
//   Senior:  tips to verify, buddy requests, my freshers, questions nobody answered yet
//   Faculty: their class tips and questions students asked (mystery feature)
// Numbers come from GET /api/home.

import { useState } from "react";
import { getHome, getUnanswered, toggleTask } from "../api";
import { useLoad } from "../useLoad";
import Skeleton from "../Skeleton";

// AskBox: a question box that opens Ask SettleIn with the question filled in.
function AskBox({ navigate }) {
  const [question, setQuestion] = useState("");
  return (
    <form
      className="ask-box"
      onSubmit={(e) => {
        e.preventDefault();
        if (question.trim()) navigate("Ask SettleIn", { question });
      }}
    >
      <input
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask anything… e.g. Where can I print near campus?"
      />
      <button className="btn primary">Ask ✨</button>
    </form>
  );
}

// FresherHome: next task card, progress, Ask box, buddy status, quick links.
function FresherHome({ user, data, navigate, reload }) {
  const task = data.next_task;
  const percent = data.plan_total ? Math.round((data.plan_done / data.plan_total) * 100) : 0;

  async function markDone() {
    await toggleTask(task.id);
    reload();
  }

  return (
    <>
      <div className="page-head">
        <p className="kicker">Namaskara 🙏</p>
        <h1>Hi {user.name}, welcome to Bengaluru.</h1>
        <p>Your first week at PES, one small step at a time.</p>
      </div>

      <div className="grid two">
        <div className="card navy next-task">
          <p className="kicker light">
            {task ? `Day ${task.day} · ${task.day_title}` : "First 7 Days"}
          </p>
          {task ? (
            <>
              <h2>{task.task}</h2>
              {task.where_to_go && <p>📍 {task.where_to_go}</p>}
              {task.what_to_carry && <p>🎒 {task.what_to_carry}</p>}
              {task.senior_tip && <p className="tip-line">💬 {task.senior_tip}</p>}
              <div className="row">
                <button className="btn primary" onClick={markDone}>✓ Mark done</button>
                {task.place && (
                  <button className="btn" onClick={() => navigate("Student Map", { placeId: task.place.id })}>
                    Show on map
                  </button>
                )}
              </div>
            </>
          ) : (
            <h2>🎉 You finished your first week plan!</h2>
          )}
          <div className="progress"><span style={{ width: `${percent}%` }} /></div>
          <p className="small">{data.plan_done} of {data.plan_total} tasks done</p>
        </div>

        <div className="stack">
          <div className="card">
            <p className="kicker">Ask SettleIn</p>
            <p className="muted small">Answers only from tips verified by seniors and PES faculty. No guesses.</p>
            <AskBox navigate={navigate} />
          </div>
          <div className="card">
            <p className="kicker">Hometown Buddy</p>
            {data.buddy ? (
              <p>
                {data.buddy.status === "accepted" ? "💛 Your buddy: " : "⏳ Waiting for "}
                <strong>{data.buddy.name}</strong>
                {data.buddy.status === "accepted" && (
                  <>
                    {" · "}
                    <button className="link-button" onClick={() => navigate("Chat", { requestId: data.buddy.request_id })}>
                      Open chat
                    </button>
                  </>
                )}
              </p>
            ) : (
              <p>
                Meet a senior from your home state.{" "}
                <button className="link-button" onClick={() => navigate("Hometown Buddy")}>Find a buddy</button>
              </p>
            )}
            {data.batchmate_requests > 0 && (
              <p className="small">
                🤝 {data.batchmate_requests} batchmate{data.batchmate_requests === 1 ? "" : "s"} said hi to you.{" "}
                <button className="link-button" onClick={() => navigate("Hometown Buddy", { tab: "freshers" })}>Say hi back</button>
              </p>
            )}
            <p className="small">
              🏠 <button className="link-button" onClick={() => navigate("Hometown Buddy", { tab: "room" })}>Open your {user.home_state || "hometown"} room</button>
            </p>
          </div>
        </div>
      </div>

      <div className="grid four quick">
        <button className="card quick-card" onClick={() => navigate("Student Map")}>📍<strong>Student Map</strong><span>Places seniors pick</span></button>
        <button className="card quick-card" onClick={() => navigate("Senior Tips")}>💬<strong>Senior Tips</strong><span>{data.verified_tips} verified tips</span></button>
        <button className="card quick-card" onClick={() => navigate("Class Tips")}>👩‍🏫<strong>Class Tips</strong><span>{data.class_tips} from your faculty</span></button>
        <button className="card quick-card red" onClick={() => navigate("Emergency Card")}>🚨<strong>Emergency Card</strong><span>Official numbers</span></button>
      </div>
    </>
  );
}

// Questions: questions Ask SettleIn couldn't answer, for seniors and faculty.
function Questions({ navigate, target, title = "Freshers asked, nobody answered yet" }) {
  const { data } = useLoad(getUnanswered, [], "unanswered");
  if (!data) return null;
  return (
    <div className="card">
      <p className="kicker">{title}</p>
      {data.length === 0 && <p className="muted">No open questions right now 🎉</p>}
      <ul className="question-list">
        {data.slice(0, 5).map((q) => (
          <li key={q.id}>
            <span>“{q.question}”</span>
            <button className="btn small" onClick={() => navigate(target, { tab: "add", question: q.question })}>
              Answer with a tip
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// SeniorHome: action cards for the senior's two jobs (guide freshers, keep tips true).
function SeniorHome({ user, data, navigate }) {
  return (
    <>
      <div className="page-head">
        <p className="kicker">Senior dashboard</p>
        <h1>Thanks for helping, {user.name}.</h1>
        <p>Freshers trust answers only after 3 seniors like you confirm them.</p>
      </div>

      <div className="grid four">
        <button className="card stat" onClick={() => navigate("Contribute", { tab: "verify" })}>
          <strong>{data.to_verify}</strong><span>tips to verify</span>
        </button>
        <button className="card stat" onClick={() => navigate("Hometown Buddy")}>
          <strong>{data.pending_requests}</strong><span>buddy requests</span>
        </button>
        <button className="card stat" onClick={() => navigate("Hometown Buddy")}>
          <strong>{data.my_freshers}</strong><span>my freshers</span>
        </button>
        <button className="card stat" onClick={() => navigate("Contribute", { tab: "mine" })}>
          <strong>{data.my_verified_tips}/{data.my_tips}</strong><span>my tips verified</span>
        </button>
      </div>

      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="card amber">
          <p className="kicker dark">Give a tip</p>
          <h2>What do you wish you knew in week one?</h2>
          <button className="btn dark" onClick={() => navigate("Contribute", { tab: "add" })}>✍️ Add a tip</button>
        </div>
        <Questions navigate={navigate} target="Contribute" />
      </div>
      <p className="muted small" style={{ marginTop: 14 }}>
        Your impact: {data.votes_given} tips checked · {data.verified_tips} verified tips helping freshers.
      </p>
    </>
  );
}

// FacultyHome: mystery feature, PES staff share how to take their class.
function FacultyHome({ user, data, navigate }) {
  return (
    <>
      <div className="page-head">
        <p className="kicker">PES faculty · {user.department}</p>
        <h1>Welcome, {user.name}.</h1>
        <p>Tell freshers how to take your class: textbooks, notebooks, how to prepare.</p>
      </div>
      <div className="grid two">
        <div className="card amber">
          <p className="kicker dark">Class tips</p>
          <h2>You've shared {data.my_class_tips} tip{data.my_class_tips === 1 ? "" : "s"}.</h2>
          <p>Students see them under Class Tips and in Ask SettleIn answers, marked “PES faculty”.</p>
          <button className="btn dark" onClick={() => navigate("Class Tips", { tab: "add" })}>👩‍🏫 Add a class tip</button>
        </div>
        <Questions navigate={navigate} target="Class Tips" title="Academic questions students asked" />
      </div>
    </>
  );
}

// Home: loads /api/home and shows the right dashboard for the role.
function Home({ user, navigate }) {
  const { data, error, reload } = useLoad(getHome, [], "home");
  if (error) return <p className="error">{error}</p>;
  if (!data) return <Skeleton />;
  if (data.role === "senior") return <SeniorHome user={user} data={data} navigate={navigate} />;
  if (data.role === "faculty") return <FacultyHome user={user} data={data} navigate={navigate} />;
  return <FresherHome user={user} data={data} navigate={navigate} reload={reload} />;
}

export default Home;
