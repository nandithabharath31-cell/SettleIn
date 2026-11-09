// Landing.jsx: the first page anyone sees, before logging in.
// It follows the prototype's landing page (docs/prototype/landing-page.png):
// hero with the tagline, the problem, the three pillars, how it works,
// the four signature features, the Emergency Card banner and the team.
// It only uses data written in this file; it doesn't call the backend.

import "./Landing.css";

// The three pillars (Settle, Solve, Belong) and the features inside each.
// "highlight" makes the middle card amber, like the prototype.
const pillars = [
  {
    icon: "📍",
    title: "Settle",
    tagline: "FIND YOUR WAY",
    points: [
      "First 7 Days Plan — a daily checklist with where to go",
      "Student Map — senior-picked places, metro and bus stops",
    ],
  },
  {
    icon: "✨",
    title: "Solve",
    tagline: "FIX EVERYDAY PROBLEMS",
    highlight: true,
    points: [
      "Ask SettleIn — answers only from verified senior tips",
      "Emergency Card — official numbers, one tap, no login",
    ],
  },
  {
    icon: "💛",
    title: "Belong",
    tagline: "FIND YOUR PEOPLE",
    points: [
      "Senior Tips — seniors share and verify what they know",
      "Hometown Buddy — seniors and freshers from your home state",
    ],
  },
];

// The four steps in "How it works".
const steps = [
  { title: "Tell us about you", text: "Hostel or PG, home state, language and branch." },
  { title: "Get your 7-day plan", text: "A day-by-day checklist: what to do, where, what to carry." },
  { title: "Ask anything", text: "Type a question — get an answer from verified senior tips." },
  { title: "Act and connect", text: "A map pin, a senior tip, or a chat with a buddy from home." },
];

// The four signature features. The last one is amber, like the prototype.
const signatureFeatures = [
  {
    icon: "?",
    title: "Ask SettleIn",
    text: "Answers only from verified, recent senior tips. No tip yet? It says so instead of guessing.",
  },
  {
    icon: "✓",
    title: "Senior Tips",
    text: "Seniors post from a Contribute tab. 3 other seniors confirm a tip before SettleIn's AI can quote it.",
  },
  {
    icon: "☰",
    title: "7-Day Plan",
    text: "Every task shows where to go, what to carry and the senior tip for it, linked to the map.",
  },
  {
    icon: "👥",
    title: "Hometown Buddy",
    text: "Meet seniors and fellow freshers from your home state. Chat inside the app — no phone numbers shared.",
    highlight: true,
  },
];

// Safety rules shown as small chips under the features.
const safetyChips = [
  "Opt-in only",
  "Seniors choose who they guide",
  "Seniors never message first",
  "In-app chat, no numbers",
  "Report & block",
  "Anti-ragging helpline",
];

// Team MOSAIC, from the pitch deck's team slide.
const team = [
  { name: "B Nanditha", role: "Team lead · Backend · Project design" },
  { name: "Chag Dhaarmi Nimishkumar", role: "Maps & data · Project design" },
  { name: "Anushka Anand", role: "Backend" },
  { name: "Avani Anand Patil", role: "Frontend" },
  { name: "Samaira Rawat", role: "AI · Database" },
];

// Skyline: a simple drawing of Bengaluru along the bottom of the hero
// (temple tower, PES block, Namma Metro, palm tree, Vidhana Soudha, auto).
// SVG draws shapes with coordinates; viewBox sets the drawing's size,
// and it stretches to fill the width of the page.
function Skyline() {
  return (
    <svg className="skyline" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect x="0" y="150" width="1200" height="50" fill="#2a3547" />
      {/* Temple tower (gopura) */}
      <polygon points="105,150 115,70 135,70 145,150" fill="#3a475c" />
      <rect x="118" y="55" width="14" height="15" fill="#3a475c" />
      <circle cx="125" cy="40" r="3" fill="#f4a73b" />
      {/* PES block with lit windows */}
      <rect x="230" y="90" width="150" height="60" fill="#3a475c" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={245 + i * 22} y="104" width="10" height="8" fill="#f4a73b" />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={`b${i}`} x={245 + i * 22} y="124" width="10" height="8" fill="#f4a73b" opacity="0.6" />
      ))}
      {/* Namma Metro (purple line) */}
      <rect x="470" y="122" width="220" height="18" rx="6" fill="#7c5cdb" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={`m${i}`} x={485 + i * 28} y="128" width="16" height="5" rx="2" fill="#ffffff" />
      ))}
      {/* Palm tree */}
      <rect x="760" y="85" width="5" height="65" fill="#3a475c" />
      <path d="M762 85 q-30 -5 -40 15 M762 85 q30 -5 40 15 M762 85 q-15 -20 -35 -18 M762 85 q15 -20 35 -18" stroke="#3a475c" strokeWidth="5" fill="none" />
      {/* Vidhana Soudha (dome) */}
      <rect x="820" y="105" width="190" height="45" fill="#3a475c" />
      <path d="M880 105 a35 35 0 0 1 70 0 z" fill="#3a475c" />
      <rect x="912" y="55" width="6" height="15" fill="#3a475c" />
      <circle cx="915" cy="50" r="3" fill="#f4a73b" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={`p${i}`} x={835 + i * 21} y="118" width="5" height="32" fill="#2a3547" />
      ))}
      {/* Gulmohar tree */}
      <rect x="1077" y="115" width="5" height="35" fill="#3a475c" />
      <circle cx="1065" cy="105" r="18" fill="#e8542f" />
      <circle cx="1090" cy="100" r="22" fill="#f06a3a" />
      <circle cx="1080" cy="85" r="16" fill="#f4a73b" />
      {/* Auto-rickshaw on the road */}
      <rect x="560" y="155" width="44" height="22" rx="8" fill="#2f9e44" />
      <rect x="560" y="155" width="44" height="9" rx="4" fill="#f4c430" />
      <circle cx="570" cy="179" r="5" fill="#111827" />
      <circle cx="596" cy="179" r="5" fill="#111827" />
      {/* Road markings */}
      <line x1="0" y1="190" x2="1200" y2="190" stroke="#f4a73b" strokeWidth="3" strokeDasharray="18 14" />
    </svg>
  );
}

// Landing: the whole public landing page.
// Props:
//   onStart(role): called with "fresher" or "senior" from the hero buttons
//   onLogin(): called by "Log in" and the demo-account link
//   onFaculty(): PES faculty sign-up (mystery feature: class tips from teachers)
//   onEmergency(): opens the Emergency Card (works without login)
// Shows: the full landing page.
function Landing({ onStart, onLogin, onFaculty, onEmergency }) {
  return (
    <div className="landing">
      <section className="landing-hero">
        <nav className="landing-nav">
          <div className="landing-logo">
            <span className="logo-pin">📍</span>
            Settle<span>In</span>
          </div>

          <div className="landing-nav-links">
            <button className="nav-emergency" onClick={onEmergency}>
              🚨 Emergency Card
            </button>
            {/* href="#how" jumps to the element with id="how" on this page */}
            <a href="#how">How it works</a>
            <a href="#faculty">For faculty</a>
            <button className="nav-plain" onClick={onLogin}>Log in</button>
            <button className="btn-amber btn-small" onClick={() => onStart("fresher")}>
              Get started
            </button>
          </div>
        </nav>

        <div className="hero-grid">
          <div>
            <span className="hero-pill">🙏 Namaskara! New to Bengaluru?</span>

            <h1>
              Find your way.
              <br />
              Find your people.
              <br />
              <span>Feel at home.</span>
            </h1>

            <p className="hero-text">
              Your first week at PES, sorted. A day-by-day plan, answers from
              seniors who've been there (never guesses), and people from your
              home state — all in one place.
            </p>

            <div className="hero-buttons">
              <button className="btn-amber" onClick={() => onStart("fresher")}>
                I'm a fresher — start here →
              </button>
              <button className="btn-outline" onClick={() => onStart("senior")}>
                I'm a senior — help out
              </button>
              <button className="btn-outline" onClick={onFaculty}>
                👩‍🏫 I'm PES faculty
              </button>
            </div>

            <p className="hero-links">
              Just looking? <button onClick={onLogin}>Try the demo account</button>
              {" · "}
              <a href="#how">How it works</a>
            </p>
          </div>

          {/* A pretend phone showing an Ask SettleIn conversation */}
          <div className="phone-wrap" aria-hidden="true">
            <div className="phone">
              <p className="phone-title">Ask SettleIn</p>
              <div className="bubble bubble-me">Where can I print near campus?</div>
              <div className="bubble bubble-bot">
                Xerox shop near Gate 2 — ₹1/page, open till 9 PM. Senior tip:
                WhatsApp your file first.
              </div>
              <div className="phone-chips">
                <span className="chip-amber">Show on map</span>
                <span>Open on Sunday?</span>
                <span>Colour print price?</span>
              </div>
              <div className="phone-input">Ask anything…</div>
            </div>

            <div className="phone-toast">
              <small>Day 1 · Arrive &amp; settle</small>
              <strong>✅ Emergency Card saved</strong>
            </div>
          </div>
        </div>

        <Skyline />
      </section>

      <div className="landing-body">
        <section className="landing-section problem">
          <div>
            <p className="kicker">THE PROBLEM</p>
            <h2>
              Freshers arrive with no local knowledge — and the help they find
              is scattered and generic.
            </h2>
          </div>

          <div className="priya-card">
            <p className="kicker">MEET PRIYA</p>
            <p>
              Day 1 at PES. New SIM? Cheap mess? Which metro to take? Her
              hostel has no water — who does she tell? She asks 5 WhatsApp
              groups and gets 5 different answers.
            </p>
            <strong>SettleIn gives her one trusted answer, verified by seniors.</strong>
          </div>
        </section>

        <section className="landing-section">
          <p className="kicker">ONE AI COMPANION, THREE PILLARS</p>
          <h2>Settle · Solve · Belong</h2>

          <div className="card-grid three">
            {pillars.map((pillar) => (
              <article
                key={pillar.title}
                className={`l-card ${pillar.highlight ? "amber" : "navy"}`}
              >
                <span className="l-card-icon">{pillar.icon}</span>
                <h3>{pillar.title}</h3>
                <p className="l-card-tag">{pillar.tagline}</p>
                <ul>
                  {pillar.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="landing-white" id="how">
        <div className="landing-section">
          <p className="kicker">HOW IT WORKS</p>
          <h2>From confused to confident</h2>

          <div className="card-grid four">
            {steps.map((step, index) => (
              <div key={step.title} className="step">
                <span className="step-number">{index + 1}</span>
                <h4>{step.title}</h4>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="landing-body">
        <section className="landing-section">
          <p className="kicker">WHAT MAKES IT SPECIAL</p>
          <h2>Our four signature features</h2>

          <div className="card-grid four">
            {signatureFeatures.map((feature) => (
              <article
                key={feature.title}
                className={`l-card ${feature.highlight ? "amber" : "navy"}`}
              >
                <span className="l-card-icon round">{feature.icon}</span>
                <h3 className="small">{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>

          <div className="chips">
            {safetyChips.map((chip, index) => (
              <span
                key={chip}
                className={index === 3 ? "dark" : index === 5 ? "amber" : ""}
              >
                {chip}
              </span>
            ))}
          </div>

          <div className="emergency-banner">
            <div>
              <p className="kicker light">ALWAYS ONE TAP AWAY · EMERGENCY CARD</p>
              <strong>
                Official numbers only — never from AI or tips. Opens without
                logging in.
              </strong>
            </div>
            <button onClick={onEmergency}>🚨 Open Emergency Card</button>
          </div>
        </section>
      </div>

      {/* For PES faculty (mystery feature, D-30): teachers share how to take their class */}
      <section className="landing-faculty" id="faculty">
        <div className="landing-section faculty-grid">
          <div>
            <p className="kicker">FOR PES FACULTY</p>
            <h2>Teach a first-year course? Tell your students how to take your class.</h2>
            <p className="faculty-text">
              Sign up with your official <strong>name@pes.edu</strong> email. Your class tips reach freshers
              straight away, marked “PES faculty”, and Ask SettleIn uses them to answer academic questions.
            </p>
            <div className="hero-buttons">
              <button className="btn-amber" onClick={onFaculty}>👩‍🏫 Faculty sign-up</button>
              <button className="btn-outline dark" onClick={onLogin}>Faculty log in</button>
            </div>
          </div>
          <div className="faculty-examples" aria-label="Example class tips">
            {[
              ["📚", "Textbooks", "Bring the prescribed textbook to every class; we solve problems straight from it."],
              ["📓", "Notebooks", "Keep a separate notebook just for problems. I check it before each unit test."],
              ["🧪", "Exams", "Always draw the free-body diagram first: half the marks are for the diagram."],
            ].map(([icon, kind, text]) => (
              <div key={kind} className="faculty-tip">
                <span className="faculty-icon">{icon}</span>
                <div>
                  <strong>{kind}</strong>
                  <p>{text}</p>
                  <small>👩‍🏫 PES faculty · Engineering Mechanics</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="landing-team">
        <div className="landing-section">
          <p className="kicker">TEAM MOSAIC</p>
          <h2>The people building it</h2>
          <p className="team-dept">Department of Computer Applications, PES University</p>

          <div className="card-grid five">
            {team.map((member) => (
              <div key={member.name} className="team-card">
                <strong>{member.name}</strong>
                <span>{member.role}</span>
              </div>
            ))}
          </div>

          <div className="team-cta">
            <strong>Every fresher deserves a friend on day one.</strong>
            <button className="btn-amber btn-small" onClick={() => onStart("fresher")}>
              Join SettleIn →
            </button>
          </div>

          <p className="team-note">
            Map places and tips in this build are sample data for the Mystara
            2.0 demo. Map data © OpenStreetMap contributors.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
