// App.jsx: the main screen of SettleIn.
// It draws the sidebar, the top bar and the page area, and decides which
// page to show: the Home dashboard, or a feature page (for now a
// "coming soon" placeholder called FeaturePreview).
// Page switching works with React state (activePage), not URLs.

// useState is a React "hook": it lets a component remember a value
// (like which page is open) and redraw itself when that value changes.
// useEffect is a hook for running code after the component appears on screen,
// e.g. asking the backend for data.
import { useEffect, useState } from "react";
import { checkBackend } from "./api";
import "./App.css";

// The links shown in the sidebar. Each name must match a page name used below.
// (Emergency Card isn't here; it's opened from the red button in the top bar.)
const navigationItems = [
  { name: "Home", icon: "⌂" },
  { name: "First 7 Days", icon: "✓" },
  { name: "Student Map", icon: "⌖" },
  { name: "Ask SettleIn", icon: "✳" },
  { name: "Senior Tips", icon: "✎" },
  { name: "Hometown Buddy", icon: "♡" },
];

// The six feature cards on the Home dashboard, one per SettleIn feature.
// Keeping them as data means we write one FeatureCard component and reuse it
// six times, instead of copying the same HTML six times.
// categoryClass picks the card's colour in App.css; page is where it navigates.
const features = [
  {
    title: "First 7 Days",
    description:
      "A simple, personalised checklist to help you settle into college life.",
    icon: "☀",
    category: "SETTLE",
    categoryClass: "settle",
    action: "Explore your plan",
    page: "First 7 Days",
  },
  {
    title: "Student Map",
    description:
      "Find food, pharmacies, printing shops and transport near campus.",
    icon: "⌖",
    category: "SETTLE",
    categoryClass: "settle",
    action: "Explore the map",
    page: "Student Map",
  },
  {
    title: "Ask SettleIn",
    description:
      "Get practical answers using verified tips shared by your seniors.",
    icon: "✳",
    category: "SOLVE",
    categoryClass: "solve",
    action: "Ask a question",
    page: "Ask SettleIn",
  },
  {
    title: "Emergency Card",
    description:
      "Keep important emergency contacts accessible when you need them.",
    icon: "＋",
    category: "SOLVE",
    categoryClass: "emergency",
    action: "Open emergency card",
    page: "Emergency Card",
  },
  {
    title: "Senior Tips",
    description:
      "Discover useful campus knowledge contributed and checked by seniors.",
    icon: "✎",
    category: "BELONG",
    categoryClass: "belong",
    action: "Explore senior tips",
    page: "Senior Tips",
  },
  {
    title: "Hometown Buddy",
    description:
      "Meet fellow students and find a senior who understands your journey.",
    icon: "♡",
    category: "BELONG",
    categoryClass: "belong",
    action: "Find your people",
    page: "Hometown Buddy",
  },
];

// Sidebar: the left menu with the logo, page links and a "New around here?" card.
// Props (inputs from the parent App):
//   activePage: name of the page that's open, so its link is highlighted
//   onNavigate: function to call with a page name when a link is clicked
// Shows: the sidebar <aside>.
function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      <button
        className="brand"
        onClick={() => onNavigate("Home")}
        aria-label="Go to SettleIn home"
      >
        <span className="brand-mark">⌂</span>

        <span className="brand-copy">
          <strong>SettleIn</strong>
          <small>YOUR CAMPUS COMPANION</small>
        </span>
      </button>

      <div className="sidebar-label">YOUR SPACE</div>

      <nav className="navigation" aria-label="Main navigation">
        {/* .map() turns each item in the array into a button.
            React needs a unique "key" on each one to keep track of them. */}
        {navigationItems.map((item) => (
          <button
            key={item.name}
            className={`nav-item ${
              activePage === item.name ? "active" : ""
            }`}
            onClick={() => onNavigate(item.name)}
          >
            <span className="nav-icon" aria-hidden="true">
              {item.icon}
            </span>

            <span>{item.name}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <span className="help-icon">✦</span>

          <h3>New around here?</h3>

          <p>
            Start small. We'll help you find your feet, one day at a time.
          </p>

          <button
            className="help-link"
            onClick={() => onNavigate("First 7 Days")}
          >
            Get started <span>→</span>
          </button>
        </div>

        <div className="sidebar-footer">
          Made for freshers, with love.
        </div>
      </div>
    </aside>
  );
}

// FeatureCard: one card on the dashboard (icon, category tag, title, button).
// Props:
//   feature: one object from the features array above
//   onNavigate: called with feature.page when the card's button is clicked
// Shows: an <article> card.
function FeatureCard({ feature, onNavigate }) {
  return (
    <article className="feature-card">
      <div className="feature-card-top">
        <div className={`feature-icon ${feature.categoryClass}`}>
          {feature.icon}
        </div>

        <span className={`category-tag ${feature.categoryClass}`}>
          {feature.category}
        </span>
      </div>

      <h3>{feature.title}</h3>

      <p>{feature.description}</p>

      <button
        className="feature-action"
        onClick={() => onNavigate(feature.page)}
      >
        {feature.action}
        <span aria-hidden="true">↗</span>
      </button>
    </article>
  );
}

// Dashboard: the Home page. Welcome banner, "your journey" strip,
// the grid of six feature cards and the community banner.
// Props:
//   onNavigate: passed down to buttons so they can open other pages
// Shows: the full home page content.
function Dashboard({ onNavigate }) {
  return (
    // <> ... </> is a "fragment": it groups several sections without
    // adding an extra <div> to the page.
    <>
      <section className="welcome-section">
        <div>
          <div className="eyebrow">
            <span className="status-dot" />
            YOUR NEW BEGINNING STARTS HERE
          </div>

          <h1>
            A little help.
            <br />
            <span>A lot more at home.</span>
          </h1>

          <p className="welcome-description">
            College life comes with a thousand little questions.
            We're here to help you figure them out, one step at a time.
          </p>

          <button
            className="primary-button"
            onClick={() => onNavigate("First 7 Days")}
          >
            Start your first 7 days
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="welcome-art" aria-label="A welcoming home illustration">
          <div className="art-circle art-circle-one" />
          <div className="art-circle art-circle-two" />

          <div className="art-sun">✳</div>

          <div className="art-house">
            <div className="house-roof" />
            <div className="house-body">
              <div className="house-window" />
              <div className="house-door" />
            </div>
          </div>

          <div className="art-leaf leaf-one">✦</div>
          <div className="art-leaf leaf-two">✦</div>

          <div className="art-caption">
            <span>✦</span> You're in the right place.
          </div>
        </div>
      </section>

      <section className="progress-section">
        <div className="progress-copy">
          <span className="progress-icon">☀</span>

          <div>
            <p className="section-kicker">YOUR JOURNEY</p>
            <h2>Your first week, made easier.</h2>
            <p className="muted-text">
              Small steps today. More confidence tomorrow.
            </p>
          </div>
        </div>

        <button
          className="text-button"
          onClick={() => onNavigate("First 7 Days")}
        >
          View your plan <span>→</span>
        </button>
      </section>

      <section className="feature-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">MADE FOR YOUR JOURNEY</p>
            <h2>Everything you need to settle in.</h2>
          </div>

          <span className="feature-count">06 FEATURES</span>
        </div>

        <div className="feature-grid">
          {features.map((feature) => (
            <FeatureCard
              key={feature.title}
              feature={feature}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </section>

      <section className="community-banner">
        <div className="community-symbol">♡</div>

        <div>
          <p className="section-kicker">YOU DON'T HAVE TO FIGURE IT OUT ALONE</p>

          <h2>Someone has been a fresher before you.</h2>

          <p>
            Learn from their experiences, find your people, and make
            this place your own.
          </p>
        </div>

        <button
          className="community-button"
          onClick={() => onNavigate("Hometown Buddy")}
        >
          Meet your community <span>→</span>
        </button>
      </section>
    </>
  );
}

// FeaturePreview: a temporary placeholder for feature pages we haven't built yet.
// As each feature is built (e.g. step 1.1 Emergency Card), App will show the
// real page component from src/pages/ instead of this.
// Props:
//   page: name of the page to show, e.g. "Student Map"
//   onNavigate: used by the "Back to home" button
// Shows: a "coming soon" panel, or a small Emergency Card demo.
function FeaturePreview({ page, onNavigate }) {
  // Look up the matching card data so we can reuse its icon and description.
  const selectedFeature = features.find(
    (feature) => feature.page === page
  );

  if (page === "Emergency Card") {
    return (
      <section className="preview-panel emergency-preview">
        <div className="preview-symbol emergency">＋</div>

        <p className="section-kicker">YOUR SAFETY MATTERS</p>

        <h1>Emergency Card</h1>

        <p className="preview-description">
          Keep important contacts within reach. These are sample
          emergency links for the interface demonstration.
        </p>

        <div className="emergency-contact">
          <div>
            <strong>Emergency services</strong>
            <p>Official emergency number</p>
          </div>

          <a href="tel:112">Call 112 ↗</a>
        </div>

        <button
          className="secondary-button"
          onClick={() => onNavigate("Home")}
        >
          ← Back to home
        </button>

        <p className="preview-note">
          This is an initial UI demonstration. We will verify and
          implement the complete emergency information in step 1.1.
        </p>
      </section>
    );
  }

  return (
    <section className="preview-panel">
      {/* ?. means "only read this if selectedFeature exists" and
          ?? means "otherwise use this fallback", so pages without a
          card (like Home) don't crash. */}
      <div
        className={`preview-symbol ${
          selectedFeature?.categoryClass ?? "settle"
        }`}
      >
        {selectedFeature?.icon ?? "⌂"}
      </div>

      <p className="section-kicker">
        {selectedFeature?.category ?? "YOUR SPACE"}
      </p>

      <h1>{page}</h1>

      <p className="preview-description">
        {selectedFeature?.description ??
          "Your SettleIn experience starts here."}
      </p>

      <div className="coming-soon-card">
        <span className="coming-soon-icon">✦</span>

        <div>
          <h3>This space is ready for its next step.</h3>

          <p>
            We'll build this feature together, connect it to real data,
            and make it fully functional in the upcoming parts.
          </p>
        </div>
      </div>

      <button
        className="secondary-button"
        onClick={() => onNavigate("Home")}
      >
        ← Back to home
      </button>
    </section>
  );
}

// App: the top-level component that holds everything together.
// Takes no props. Remembers which page is open and whether the backend is
// reachable, and shows the sidebar, top bar, the current page and the footer.
function App() {
  // activePage = the page name currently shown (starts as "Home").
  // setActivePage = the only way to change it; calling it makes React redraw
  // the screen with the new page.
  const [activePage, setActivePage] = useState("Home");

  // backendStatus = "checking" until the backend answers, then "online" or "offline".
  const [backendStatus, setBackendStatus] = useState("checking");

  // Ask the backend once, when the app first opens.
  // The empty [] at the end means "run only once", not on every redraw.
  useEffect(() => {
    checkBackend()
      .then(() => setBackendStatus("online"))
      .catch(() => setBackendStatus("offline"));
  }, []);

  // handleNavigate: switches to the given page name and scrolls to the top.
  // It's passed down as the onNavigate prop, so any button can change pages.
  function handleNavigate(page) {
    setActivePage(page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
      />

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            YOUR JOURNEY <span>/</span> {activePage.toUpperCase()}
          </div>

          <div className="topbar-actions">
            <span className="topbar-note">
              A new chapter begins here.
            </span>

            {/* Small dot showing whether the frontend can reach the backend. */}
            <span className={`backend-status ${backendStatus}`}>
              <span className="backend-dot" aria-hidden="true" />
              {backendStatus === "checking" && "Checking backend…"}
              {backendStatus === "online" && "Backend online"}
              {backendStatus === "offline" && "Backend offline"}
            </span>

            <button
              className="emergency-button"
              onClick={() => handleNavigate("Emergency Card")}
            >
              <span aria-hidden="true">＋</span>
              Emergency
            </button>
          </div>
        </header>

        <div className="page-content">
          {/* Conditional rendering: condition ? showThis : otherwiseThis */}
          {activePage === "Home" ? (
            <Dashboard onNavigate={handleNavigate} />
          ) : (
            <FeaturePreview
              page={activePage}
              onNavigate={handleNavigate}
            />
          )}

          <footer className="page-footer">
            <span>SettleIn © 2026</span>

            <span>Find your way. Find your people. Feel at home.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;