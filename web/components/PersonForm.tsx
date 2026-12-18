"use client";

import { useState } from "react";
import { fieldStyle, labelStyle, PlaceField, type Where } from "./PlaceField";
import { api } from "@/lib/api";
import type { Person } from "@/lib/types";

const RELATIONSHIPS = ["Partner", "Family", "Friend", "Colleague", "Other"];

/** Add someone for synastry, opened in place at the bottom of the Chart page. */
export function PersonForm({ onSaved, onCancel }: { onSaved: (p: Person) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("Partner");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [unknown, setUnknown] = useState(false);
  const [where, setWhere] = useState<Where | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!where) { setError("Choose a birth place from the list, or enter coordinates."); return; }
    if (!unknown && !time) { setError("Add a birth time, or tick “Time unknown”."); return; }
    setSaving(true);
    try {
      const p = await api<Person>("/people", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim(), relationship, date, time: unknown ? null : time, time_unknown: unknown, ...where }),
      });
      onSaved(p);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card journal-card" style={{ width: "100%", gap: 18 }} noValidate aria-label="Add a person">
      <label style={labelStyle}>Name
        <input style={fieldStyle} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="off" />
      </label>

      <fieldset style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        <legend style={{ font: "500 13px var(--body)", marginBottom: 6 }}>Relationship</legend>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {RELATIONSHIPS.map((r) => (
            <button key={r} type="button" aria-pressed={relationship === r} onClick={() => setRelationship(r)} className="person-chip">{r}</button>
          ))}
        </div>
      </fieldset>

      <label style={labelStyle}>Birth date
        <input type="date" style={fieldStyle} value={date} onChange={(e) => setDate(e.target.value)} required min="1800-01-01" max="2399-12-31" />
      </label>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <label style={labelStyle}>Birth time (local clock time)
          <input type="time" style={{ ...fieldStyle, opacity: unknown ? 0.5 : 1 }} value={time} onChange={(e) => setTime(e.target.value)} disabled={unknown} />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, font: "400 14px var(--body)", cursor: "pointer" }}>
          <input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} style={{ width: 20, height: 20, accentColor: "#e2b65c" }} />
          Time unknown (uses noon; their houses and Ascendant are left out)
        </label>
      </div>

      <PlaceField onChange={setWhere} />

      {error && <p role="alert" style={{ margin: 0, color: "#e08a5c", font: "500 13px var(--body)" }}>{error}</p>}
      <div style={{ display: "flex", gap: 18, alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
        <button type="submit" className="btn-save" disabled={saving || !name.trim() || !date}>
          <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill="currentColor" /></svg>
          {saving ? "Saving…" : "Compare charts"}
        </button>
        <button type="button" className="link-btn" onClick={onCancel} style={{ color: "var(--muted)", textDecoration: "none", fontSize: 13 }}>Cancel</button>
      </div>
      <p className="muted" style={{ margin: 0, textAlign: "center", font: "400 11px/1.5 var(--body)" }}>Their chart is kept on your own engine, never sent anywhere else.</p>
    </form>
  );
}
