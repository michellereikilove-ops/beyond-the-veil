"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export interface Where { place: string; lat: number; lon: number; tz: string }
interface Place { label: string; lat: number; lon: number; tz: string }

export const fieldStyle: React.CSSProperties = {
  width: "100%", minHeight: 44, padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(226,182,92,.35)",
  background: "rgba(6,11,22,.7)", color: "var(--cream)", font: "400 15px var(--body)", colorScheme: "dark", boxSizing: "border-box",
};
export const labelStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, font: "500 13px var(--body)", color: "var(--text)" };

/** Birthplace search (offline list on the engine) with a coordinates fallback. */
export function PlaceField({ initial, onChange, label = "Birth place" }: { initial?: Where | null; onChange: (w: Where | null) => void; label?: string }) {
  const [query, setQuery] = useState(initial?.place ?? "");
  const [results, setResults] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(initial ? { label: initial.place, lat: initial.lat, lon: initial.lon, tz: initial.tz } : null);
  const [manual, setManual] = useState(false);
  const [lat, setLat] = useState(initial ? String(initial.lat) : "");
  const [lon, setLon] = useState(initial ? String(initial.lon) : "");
  const [tz, setTz] = useState(initial?.tz ?? "");

  useEffect(() => {
    if (place || manual || query.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(() => {
      api<{ results: Place[] }>(`/places?q=${encodeURIComponent(query)}`).then((d) => setResults(d.results)).catch(() => setResults([]));
    }, 220);
    return () => clearTimeout(t);
  }, [query, place, manual]);

  useEffect(() => {
    if (manual) {
      const ok = lat !== "" && lon !== "" && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lon)) && tz.includes("/");
      onChange(ok ? { place: query || "Custom place", lat: Number(lat), lon: Number(lon), tz } : null);
    } else {
      onChange(place ? { place: place.label, lat: place.lat, lon: place.lon, tz: place.tz } : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manual, place, lat, lon, tz, query]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, position: "relative" }}>
      <label style={labelStyle}>{label}
        <input style={fieldStyle} value={query} placeholder="City, state or country" autoComplete="off"
          onChange={(e) => { setQuery(e.target.value); setPlace(null); }}
          role="combobox" aria-expanded={results.length > 0} aria-controls="place-list" aria-autocomplete="list" />
      </label>
      {place && <p style={{ margin: 0, font: "400 12px var(--body)", color: "var(--teal)" }}>✓ {place.label} · {place.tz.replace("_", " ")}</p>}
      {results.length > 0 && (
        <ul id="place-list" role="listbox" style={{ listStyle: "none", margin: 0, padding: 6, borderRadius: 12, border: "1px solid rgba(226,182,92,.35)", background: "#0b1626" }}>
          {results.map((r) => (
            <li key={`${r.label}-${r.lat}`} role="option" aria-selected={false}>
              <button type="button" onClick={() => { setPlace(r); setQuery(r.label); setResults([]); }}
                style={{ width: "100%", minHeight: 44, textAlign: "left", padding: "0 10px", border: 0, borderRadius: 8, background: "transparent", color: "var(--cream)", cursor: "pointer", font: "400 14px var(--body)" }}>
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="link-btn" style={{ alignSelf: "flex-start", minHeight: 36, fontSize: 13 }} onClick={() => { setManual(!manual); setPlace(null); }}>
        {manual ? "Search for the place instead" : "Can’t find it? Enter coordinates"}
      </button>
      {manual && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={labelStyle}>Latitude (N +, S −)<input style={fieldStyle} inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} /></label>
          <label style={labelStyle}>Longitude (E +, W −)<input style={fieldStyle} inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} /></label>
          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>Time zone (for example America/Chicago)<input style={fieldStyle} value={tz} onChange={(e) => setTz(e.target.value)} /></label>
        </div>
      )}
    </div>
  );
}
