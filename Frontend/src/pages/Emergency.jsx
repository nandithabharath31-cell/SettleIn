// Emergency.jsx: the Emergency Card (prototype screen 14). Works WITHOUT login.
// Official numbers only: never from AI or tips. They live here in the frontend
// (not the database) so the card opens even when the backend or internet is down.
// Personal contacts (warden / PG owner / family) are saved only on this phone
// (localStorage). "Share my location" makes a Google Maps link to send.

import { useState } from "react";

// Official national helplines (verified). Campus numbers: TODO verify with PES before launch.
const OFFICIAL = [
  { name: "Emergency (police, fire, ambulance)", number: "112", note: "All-India emergency number" },
  { name: "Ambulance", number: "108", note: "Free, Karnataka" },
  { name: "Anti-Ragging Helpline (UGC)", number: "1800-180-5522", note: "24×7, toll-free" },
  { name: "Women's Helpline", number: "1091", note: "24×7" },
  { name: "Police", number: "100", note: "Or use 112" },
];

const WHAT_TO_DO = [
  ["🤒 Medical", "Call 108 or go to the nearest hospital. Tell your warden and your buddy. Carry your ID card."],
  ["📱 Lost phone or wallet", "Block your SIM and UPI from a friend's phone, then file a report at the nearest police station."],
  ["🚫 Ragging or harassment", "Call 1800-180-5522 (anti-ragging, 24×7). You can stay anonymous. Tell the warden or the college office."],
  ["🌙 Unsafe at night", "Go to a lit, busy place, call 112, and share your location with someone you trust."],
];

const STORAGE_KEY = "settlein_contacts";

// loadContacts: reads saved personal contacts (try/catch: storage can be blocked).
function loadContacts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function Emergency() {
  const [contacts, setContacts] = useState(loadContacts);
  const [form, setForm] = useState({ name: "", number: "" });
  const [locationMsg, setLocationMsg] = useState("");

  function save(list) {
    setContacts(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // storage blocked: the contacts still work until the tab closes
    }
  }

  function addContact(e) {
    e.preventDefault();
    if (!form.name || !form.number || contacts.length >= 3) return;
    save([...contacts, form]);
    setForm({ name: "", number: "" });
  }

  // shareLocation: asks the phone for its location ONCE and shares a map link.
  // The location is never sent to our server.
  function shareLocation() {
    if (!navigator.geolocation) return setLocationMsg("This browser can't find your location.");
    setLocationMsg("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const link = `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`;
        const text = `I need help. My location: ${link}`;
        if (navigator.share) {
          try {
            await navigator.share({ title: "My location", text });
            return setLocationMsg("Shared.");
          } catch {
            // share sheet closed: fall back to WhatsApp below
          }
        }
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
        setLocationMsg(`Location link: ${link}`);
      },
      () => setLocationMsg("Location permission was denied. Turn it on in your browser settings."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="emergency">
      <div className="emergency-hero">
        <p className="kicker light">Always one tap away</p>
        <h1>🚨 Emergency Card</h1>
        <p>Official numbers only — never from AI or tips. Works without logging in.</p>
      </div>

      <div className="grid two">
        <div className="stack">
          {OFFICIAL.map((c) => (
            <a key={c.number} className="card call-row" href={`tel:${c.number.replace(/-/g, "")}`}>
              <span>
                <strong>{c.name}</strong>
                <br />
                <span className="muted small">{c.note}</span>
              </span>
              <span className="call-number">📞 {c.number}</span>
            </a>
          ))}
          <div className="card">
            <strong>Campus security & health centre</strong>
            <p className="muted small">Numbers are on your ID card and the hostel notice board. (TODO: verify official campus numbers with PES.)</p>
          </div>
        </div>

        <div className="stack">
          <button className="btn danger big" onClick={shareLocation}>📍 Share my location</button>
          {locationMsg && <p className="notice small">{locationMsg}</p>}

          <div className="card">
            <p className="kicker">My contacts (saved on this phone only)</p>
            {contacts.map((c, i) => (
              <div key={i} className="call-row inline">
                <a href={`tel:${c.number}`}><strong>{c.name}</strong> · 📞 {c.number}</a>
                <button className="btn small" onClick={() => save(contacts.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
            {contacts.length < 3 && (
              <form className="form" onSubmit={addContact}>
                <input placeholder="Warden / PG owner / parent" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input placeholder="Phone number" inputMode="tel" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
                <button className="btn">+ Save contact</button>
              </form>
            )}
          </div>

          {WHAT_TO_DO.map(([title, text]) => (
            <div key={title} className="card">
              <strong>{title}</strong>
              <p className="small">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Emergency;
