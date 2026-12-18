"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { Person } from "@/lib/types";

interface Place { label: string; lat: number; lon: number; tz: string }

const RELATIONSHIPS = ["Partner", "Family", "Friend", "Colleague", "Other"];

const field: React.CSSProperties = {
  width: "100%", minHeight: 44, padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(226,182,92,.35)",
  background: "rgba(6,11,22,.7)", color: "var(--cream)", font: "400 15px var(--body)", colorScheme: "dark",
};
const labelStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, font: "500 13px var(--body)", color: "var(--text)" };

export default function AddPersonPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("Partner");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [unknown, setUnknown] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [manual, setManual] = useState(false);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [tz, setTz] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (place || manual || query.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(() => {
      api<{ results: Place[] }>(`/places?q=${encodeURIComponent(query)}`).then((d) => setResults(d.results)).catch(() => setResults([]));
    }, 220);
    return () => clearTimeout(t);
  }, [query, place, manual]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const where = manual
      ? { place: query || "Custom place", lat: Number(lat), lon: Number(lon), tz }
      : place && { place: place.label, lat: place.lat, lon: place.lon, tz: place.tz };
    if (!where) { setError("Choose a birth place from the list, or enter coordinates."); return; }
    if (!unknown && !time) { setError("Add a birth time, or tick “Time unknown”."); return; }
    setSaving(true);
    try {
      const p = await api<Person>("/people", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim(), relationship, date, time: unknown ? null : time, time_unknown: unknown, ...where }),
      });
      router.push(`/synastry?person=${p.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Shell kicker="Synastry" title="Add a person" sub="Their chart is kept on your own engine, never sent anywhere else.">
      <main className="main">
        <form onSubmit={submit} className="card" style={{ gap: 16 }} noValidate>
          <label style={labelStyle}>Name
            <input style={field} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="off" />
          </label>

          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            <legend style={{ font: "500 13px var(--body)", marginBottom: 6 }}>Relationship</legend>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {RELATIONSHIPS.map((r) => (
                <button key={r} type="button" aria-pressed={relationship === r} onClick={() => setRelationship(r)}
                  style={{ minHeight: 40, padding: "0 14px", borderRadius: 999, cursor: "pointer", font: "600 13px var(--body)",
                    border: relationship === r ? "0" : "1px solid rgba(234,167,189,.5)", background: relationship === r ? "#eaa7bd" : "transparent",
                    color: relationship === r ? "#1a0f16" : "var(--cream)" }}>{r}</button>
              ))}
            </div>
          </fieldset>

          <label style={labelStyle}>Birth date
            <input type="date" style={field} value={date} onChange={(e) => setDate(e.target.value)} required min="1800-01-01" max="2399-12-31" />
          </label>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label style={labelStyle}>Birth time (local clock time)
              <input type="time" style={{ ...field, opacity: unknown ? 0.5 : 1 }} value={time} onChange={(e) => setTime(e.target.value)} disabled={unknown} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, font: "400 14px var(--body)", cursor: "pointer" }}>
              <input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} style={{ width: 20, height: 20, accentColor: "#e2b65c" }} />
              Time unknown (uses noon; their houses and Ascendant are left out)
            </label>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, position: "relative" }}>
            <label style={labelStyle}>Birth place
              <input style={field} value={query} placeholder="City, state or country" autoComplete="off"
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
            <button type="button" onClick={() => { setManual(!manual); setPlace(null); }}
              style={{ alignSelf: "flex-start", minHeight: 36, padding: 0, border: 0, background: "transparent", color: "var(--gold)", cursor: "pointer", font: "500 13px var(--body)", textDecoration: "underline" }}>
              {manual ? "Search for the place instead" : "Can’t find it? Enter coordinates"}
            </button>
            {manual && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label style={labelStyle}>Latitude (N +, S −)<input style={field} inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} /></label>
                <label style={labelStyle}>Longitude (E +, W −)<input style={field} inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} /></label>
                <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>Time zone (for example America/Chicago)<input style={field} value={tz} onChange={(e) => setTz(e.target.value)} /></label>
              </div>
            )}
          </div>

          {error && <p role="alert" style={{ margin: 0, color: "#e08a5c", font: "500 13px var(--body)" }}>{error}</p>}
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="submit" className="btn-gold" disabled={saving || !name.trim() || !date}>{saving ? "Saving…" : "Save and compare"}</button>
            <a href="/synastry" style={{ font: "500 14px var(--body)" }}>Cancel</a>
          </div>
        </form>
      </main>
    </Shell>
  );
}
