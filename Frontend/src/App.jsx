// App.jsx: the main screen of SettleIn.
// Decides which page to show, keeps who is logged in, and draws the shell:
// the sidebar (different for freshers, seniors and faculty), the top bar with
// the red Emergency button and the profile chip, and the page area.
// Page switching works with React state (activePage), not URLs.
// Every screen follows the Figma prototype (docs/PROTOTYPE.md).

// useState lets a component remember a value and redraw when it changes.
// useEffect runs code after the component appears (e.g. asking the backend).
import { useEffect, useState } from "react";
import {
  checkBackend, getBuddies, getChats, getClassTips, getHome, getMe, getMyTips, getPlaces,
  getPlan, getSampleQuestions, getTips, getTipsToVerify, getToken, getUnanswered, logout,
} from "./api";
import { clearCache, prefetch } from "./useLoad";
import { yearLabel } from "./pes";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RegisterFaculty from "./pages/RegisterFaculty";
import Verify from "./pages/Verify";
import Home from "./pages/Home";
import Plan from "./pages/Plan";
import MapPage from "./pages/MapPage";
import Ask from "./pages/Ask";
import Tips from "./pages/Tips";
import Contribute from "./pages/Contribute";
import ClassTips from "./pages/ClassTips";
import Buddy from "./pages/Buddy";
import Chat from "./pages/Chat";
import Emergency from "./pages/Emergency";
import Profile from "./pages/Profile";
import "./App.css";
import "./pages/pages.css";

// Pages anyone can open without logging in. Every other page needs login.
const PUBLIC_PAGES = ["Landing", "Login", "Register", "RegisterFaculty", "Verify", "Emergency Card"];

// Sidebar links for each kind of user (icon, page name).
const NAV = {
  fresher: [
    ["🏠", "Home"], ["✅", "First 7 Days"], ["📍", "Student Map"], ["✨", "Ask SettleIn"],
    ["💬", "Senior Tips"], ["👩‍🏫", "Class Tips"], ["💛", "Hometown Buddy"],
  ],
  senior: [
    ["🏠", "Home"], ["✍️", "Contribute"], ["📍", "Student Map"], ["✨", "Ask SettleIn"],
    ["💬", "Senior Tips"], ["👩‍🏫", "Class Tips"], ["💛", "Hometown Buddy"],
  ],
  faculty: [
    ["🏠", "Home"], ["👩‍🏫", "Class Tips"], ["✨", "Ask SettleIn"], ["📍", "Student Map"],
  ],
};

// warmUp: right after login, loads the main pages' data in the background (all at
// once), so opening any page from the sidebar is instant. Keys match the pages' useLoad keys.
function warmUp(role) {
  const common = [
    ["home", getHome], ["places", getPlaces], ["samples", getSampleQuestions],
    ["classTips:", () => getClassTips("")],
  ];
  // Senior Tips are for students only (D-35), so faculty don't preload them.
  const tips = [["tips::top", () => getTips("", "top")], ["tips::new", () => getTips("", "new")]];
  const byRole = {
    fresher: [...tips, ["plan", getPlan], ["buddies", getBuddies], ["chats", getChats]],
    senior: [...tips, ["buddies", getBuddies], ["chats", getChats], ["toVerify", getTipsToVerify], ["myTips", getMyTips], ["unanswered", getUnanswered]],
    faculty: [["unanswered", getUnanswered]],
  };
  prefetch([...common, ...(byRole[role] ?? [])]);
}

// roleLabel: "Fresher", "Senior · 3rd year" or "PES faculty".
function roleLabel(user) {
  if (user.role === "faculty") return "PES faculty";
  if (user.role === "senior") return `Senior · ${yearLabel(user.year_of_study)}`;
  return "Fresher";
}

function App() {
  // activePage = the page shown now; params = extra info for it,
  // e.g. { placeId } for "Show on map" or { requestId } for a chat.
  const [activePage, setActivePage] = useState("Landing");
  const [params, setParams] = useState({});
  const [user, setUser] = useState(null);
  const [pending, setPending] = useState(null);       // { login, email, demoMode, purpose } while entering a code
  const [backendStatus, setBackendStatus] = useState("checking");
  const [menuOpen, setMenuOpen] = useState(false);    // sidebar on phones

  useEffect(() => {
    checkBackend()
      .then(() => setBackendStatus("online"))
      .catch(() => setBackendStatus("offline"));
    // A saved token means the person logged in earlier: ask who it is.
    if (getToken()) {
      getMe()
        .then((me) => {
          setUser(me);
          warmUp(me.role);
          setActivePage("Home");
        })
        .catch(() => logout());
    }
  }, []);

  // navigate: opens a page (with optional params). Logged-out people asking
  // for a login-only page are sent to Login instead.
  function navigate(page, newParams = {}) {
    setActivePage(!user && !PUBLIC_PAGES.includes(page) ? "Login" : page);
    setParams(newParams);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLoggedIn(profile) {
    clearCache();              // a new person: never show the previous person's data
    warmUp(profile.role);
    setUser(profile);
    setPending(null);
    setActivePage("Home");
    setParams({});
  }

  function handleLogout() {
    logout();
    clearCache();
    setUser(null);
    setActivePage("Landing");
  }

  function handleNeedsCode(info) {
    setPending(info);
    setActivePage("Verify");
  }

  const authProps = {
    onHome: () => navigate("Landing"),
    onEmergency: () => navigate("Emergency Card"),
  };

  // ----- full-screen public pages -----
  if (activePage === "Landing") {
    return (
      <Landing
        onStart={() => navigate(user ? "Home" : "Register")}
        onLogin={() => navigate(user ? "Home" : "Login")}
        onFaculty={() => navigate(user ? "Home" : "RegisterFaculty")}
        onEmergency={() => navigate("Emergency Card")}
      />
    );
  }
  if (activePage === "Login") {
    return (
      <Login
        {...authProps}
        onLoggedIn={handleLoggedIn}
        onNeedsCode={handleNeedsCode}
        onNoAccount={(info) =>
          info.kind === "faculty"
            ? navigate("RegisterFaculty", { email: info.email })
            : navigate("Register", { srn: info.srn })
        }
        onRegister={() => navigate("Register")}
        onRegisterFaculty={() => navigate("RegisterFaculty")}
      />
    );
  }
  if (activePage === "Register") {
    return <Register {...authProps} initialSrn={params.srn} onCodeSent={(info) => handleNeedsCode({ ...info, purpose: "signup" })} onLogin={() => navigate("Login")} />;
  }
  if (activePage === "RegisterFaculty") {
    return <RegisterFaculty {...authProps} initialEmail={params.email} onCodeSent={(info) => handleNeedsCode({ ...info, purpose: "signup" })} onLogin={() => navigate("Login")} />;
  }
  if (activePage === "Verify" && pending) {
    return <Verify {...authProps} pending={pending} onVerified={handleLoggedIn} onBack={() => navigate("Login")} />;
  }

  // Emergency Card works without login: show it in a simple frame.
  if (!user) {
    return (
      <div className="public-frame">
        <button className="public-back" onClick={() => navigate("Landing")}>← SettleIn</button>
        <Emergency />
      </div>
    );
  }

  // ----- logged-in pages -----
  const pageProps = { user, params, navigate };
  const pages = {
    Home: <Home {...pageProps} />,
    "First 7 Days": <Plan {...pageProps} />,
    "Student Map": <MapPage {...pageProps} />,
    "Ask SettleIn": <Ask {...pageProps} />,
    "Senior Tips": <Tips {...pageProps} />,
    Contribute: <Contribute {...pageProps} />,
    "Class Tips": <ClassTips {...pageProps} />,
    "Hometown Buddy": <Buddy {...pageProps} />,
    Chat: <Chat {...pageProps} />,
    "Emergency Card": <Emergency {...pageProps} />,
    "My details": (
      <Profile
        user={user}
        onSaved={(saved) => {
          setUser(saved);
          clearCache();          // plan and buddy matches depend on these details
          warmUp(saved.role);
        }}
      />
    ),
  };

  return (
    <div className="shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <button className="side-logo" onClick={() => navigate("Landing")}>
          📍 Settle<span>In</span>
        </button>
        <nav aria-label="Main navigation">
          {NAV[user.role].map(([icon, name]) => (
            <button
              key={name}
              className={`side-link ${activePage === name ? "active" : ""}`}
              onClick={() => navigate(name)}
            >
              <span aria-hidden="true">{icon}</span> {name}
            </button>
          ))}
        </nav>
        <button className="side-emergency" onClick={() => navigate("Emergency Card")}>
          🚨 Emergency Card
        </button>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">☰</button>
          <span className="topbar-title">{activePage}</span>
          <span className={`backend-dot ${backendStatus}`} title={`Backend ${backendStatus}`} />
          <button className="sos" onClick={() => navigate("Emergency Card")}>🚨 SOS</button>
          <span className="profile-chip">
            <button className="chip-name" onClick={() => navigate("My details")} title="Edit my details">
              <strong>{user.name}</strong>
            </button>
            <span className={`role-badge ${user.role}`}>{roleLabel(user)}</span>
            <button onClick={handleLogout}>Log out</button>
          </span>
        </header>

        <div className="content">{pages[activePage] ?? pages.Home}</div>
      </main>
    </div>
  );
}

export default App;
