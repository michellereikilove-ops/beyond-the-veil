"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fieldStyle, labelStyle, PlaceField, type Where } from "@/components/PlaceField";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { Person } from "@/lib/types";

const RELATIONSHIPS = ["Partner", "Family", "Friend", "Colleague", "Other"];

const field = fieldStyle;

export default function AddPersonPage() {
  const router = useRouter();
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

          <PlaceField onChange={setWhere} />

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
