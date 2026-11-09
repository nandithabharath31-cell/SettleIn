// Plan.jsx: First 7 Days (prototype screen 06).
// Day-by-day tasks from the team's plan (docs/database/data/plan_tasks.csv),
// filtered by hostel, PG or day scholar (D-35). Each task shows where to go, what to carry and a
// senior tip; "Show on map" opens the Student Map at that place.
// Ticks are saved per account (POST /api/plan/{id}/toggle).

import { useState } from "react";
import { getPlan, toggleTask } from "../api";
import { useLoad } from "../useLoad";
import Skeleton from "../Skeleton";

function Plan({ user, navigate }) {
  const { data: tasks, error, reload } = useLoad(getPlan, [], "plan");
  const [openDay, setOpenDay] = useState(null);

  if (error) return <p className="error">{error}</p>;
  if (!tasks) return <Skeleton cards={3} />;

  const done = tasks.filter((t) => t.done).length;
  // Group the tasks by day: { 1: [...], 2: [...] }
  const days = {};
  tasks.forEach((t) => (days[t.day] = [...(days[t.day] ?? []), t]));
  // Open the first day that still has work, unless the student picked one.
  const firstOpen = Object.keys(days).find((d) => days[d].some((t) => !t.done)) ?? "1";
  const current = openDay ?? firstOpen;

  async function toggle(id) {
    await toggleTask(id);
    reload();
  }

  return (
    <>
      <div className="page-head">
        <p className="kicker">Settle · First 7 Days</p>
        <h1>Your first week, sorted.</h1>
        <p>
          Personalised for {{ pg: "a PG student", day: "a day scholar" }[user.stay] ?? "a hostel student"}. {done} of {tasks.length} done.
        </p>
        <div className="progress light"><span style={{ width: `${(done / tasks.length) * 100}%` }} /></div>
      </div>

      <div className="day-tabs">
        {Object.keys(days).map((d) => {
          const all = days[d].every((t) => t.done);
          return (
            <button key={d} className={`day-tab ${current === d ? "active" : ""}`} onClick={() => setOpenDay(d)}>
              <strong>Day {d}</strong>
              <span>{days[d][0].day_title}</span>
              {all && <em>✓</em>}
            </button>
          );
        })}
      </div>

      <div className="stack">
        {days[current].map((t) => (
          <div key={t.id} className={`card task ${t.done ? "done" : ""}`}>
            <button className={`check ${t.done ? "on" : ""}`} onClick={() => toggle(t.id)} aria-label="Mark done">
              {t.done ? "✓" : ""}
            </button>
            <div className="task-body">
              <div className="task-title">
                <strong>{t.task}</strong>
                {t.category && <span className="badge">{t.category}</span>}
                {t.applies_to !== "all" && <span className="badge pending">{{ hostel: "Hostel", pg: "PG", day: "Day scholar" }[t.applies_to]}</span>}
              </div>
              {t.where_to_go && <p>📍 <b>Where:</b> {t.where_to_go}</p>}
              {t.what_to_carry && <p>🎒 <b>Carry:</b> {t.what_to_carry}</p>}
              {t.senior_tip && <p className="tip-line">💬 <b>Senior tip:</b> {t.senior_tip}</p>}
              <div className="row">
                {t.place && (
                  <button className="btn small" onClick={() => navigate("Student Map", { placeId: t.place.id })}>
                    📍 Show on map
                  </button>
                )}
                <button className="btn small" onClick={() => navigate("Ask SettleIn", { question: t.task })}>
                  ✨ Ask about it
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default Plan;
