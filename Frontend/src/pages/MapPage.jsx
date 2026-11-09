// MapPage.jsx: Student Map (prototype screen 07).
// React Leaflet draws an OpenStreetMap map (free, no API key) centred on the
// PES RR campus, with a pin for every place from GET /api/places.
// Filter chips by category; each pin shows timings, walking time, senior tips
// and a Directions link (Google Maps). "Show on map" from other pages opens
// the map focused on one place (params.placeId).

import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getPlaces } from "../api";
import { useLoad } from "../useLoad";
import Skeleton from "../Skeleton";

const CAMPUS = [12.935, 77.537];
const ICONS = { Campus: "🎓", Food: "🍛", Print: "🖨️", Health: "💊", Transport: "🚇" };

// pinIcon: a round emoji pin (Leaflet's default image pins break with Vite).
function pinIcon(category, selected) {
  return L.divIcon({
    className: "",
    html: `<div class="pin ${selected ? "selected" : ""}">${ICONS[category] ?? "📍"}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
  });
}

// FlyTo: moves the map to the selected place (useMap gives us the Leaflet map).
function FlyTo({ place }) {
  const map = useMap();
  useEffect(() => {
    if (place) map.flyTo([place.lat, place.lng], 17, { duration: 0.8 });
  }, [place, map]);
  return null;
}

function MapPage({ params }) {
  const { data: places, error } = useLoad(getPlaces, [], "places");
  const [filter, setFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(params.placeId ?? null);

  if (error) return <p className="error">{error}</p>;
  if (!places) return <Skeleton cards={2} />;

  const categories = ["All", ...new Set(places.map((p) => p.category))];
  const shown = places.filter((p) => filter === "All" || p.category === filter);
  const selected = places.find((p) => p.id === selectedId);

  return (
    <>
      <div className="page-head">
        <p className="kicker">Settle · Student Map</p>
        <h1>Places seniors actually use.</h1>
        <p>Around PES RR campus. Tap a pin for timings, walking time and senior tips.</p>
      </div>

      <div className="chips" style={{ marginBottom: 14 }}>
        {categories.map((c) => (
          <button key={c} className={`chip ${filter === c ? "active" : ""}`} onClick={() => setFilter(c)}>
            {ICONS[c] ?? "🗺️"} {c}
          </button>
        ))}
      </div>

      <div className="map-layout">
        <div className="map-box">
          <MapContainer center={CAMPUS} zoom={15} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {shown.map((p) => (
              <Marker
                key={p.id}
                position={[p.lat, p.lng]}
                icon={pinIcon(p.category, p.id === selectedId)}
                eventHandlers={{ click: () => setSelectedId(p.id) }}
              >
                <Popup>
                  <strong>{p.name}</strong>
                  <br />
                  🚶 {p.walk_min} min walk{p.timings && <> · 🕒 {p.timings}</>}
                </Popup>
              </Marker>
            ))}
            <FlyTo place={selected} />
          </MapContainer>
        </div>

        <div className="place-list">
          {selected && (
            <div className="card place-detail">
              <p className="kicker">{ICONS[selected.category]} {selected.category}</p>
              <h2>{selected.name}</h2>
              <p>🚶 {selected.walk_min} min walk from the main gate</p>
              {selected.timings && <p>🕒 {selected.timings}</p>}
              {selected.description && <p>{selected.description}</p>}
              {selected.tips.map((t) => (
                <p key={t.id} className="tip-line">💬 <b>{t.title}:</b> {t.body}</p>
              ))}
              <a
                className="btn primary"
                href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}&travelmode=walking`}
                target="_blank"
                rel="noreferrer"
              >
                🧭 Directions
              </a>
            </div>
          )}
          {shown.map((p) => (
            <button key={p.id} className={`place-row ${p.id === selectedId ? "active" : ""}`} onClick={() => setSelectedId(p.id)}>
              <span>{ICONS[p.category] ?? "📍"}</span>
              <span className="place-name">{p.name}</span>
              <span className="muted small">{p.walk_min} min</span>
            </button>
          ))}
        </div>
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>Map data © OpenStreetMap contributors.</p>
    </>
  );
}

export default MapPage;
