"use client";

import { Logo, Nav } from "./Nav";
import type { Tradition } from "@/lib/types";

/** Page frame shared by every screen: starfield, side rail or bottom bar, header. */
export function Shell({ kicker, title, sub, tradition, onTradition, children, shoot, actions }: {
  kicker: string; title: string; sub?: React.ReactNode; tradition?: Tradition;
  onTradition?: (t: Tradition) => void; children: React.ReactNode; shoot?: string; actions?: React.ReactNode;
}) {
  return (
    <div className="shell">
      <Nav variant="rail" />
      <div className="page sky">
        <svg aria-hidden="true" width="150" height="110" viewBox="0 0 150 110" style={{ position: "absolute", top: 64, right: 8, zIndex: -1, opacity: 0.45 }}>
          <polyline points="8,92 34,70 58,78 82,46 110,40 138,12" fill="none" stroke="#e2b65c" strokeWidth=".7" strokeDasharray="2,3" />
          <polyline points="82,46 92,84" fill="none" stroke="#e2b65c" strokeWidth=".7" strokeDasharray="2,3" />
          <g fill="#f3d48f"><circle cx="8" cy="92" r="1.6" /><circle cx="34" cy="70" r="2" /><circle cx="58" cy="78" r="1.4" /><circle cx="82" cy="46" r="2.4" /><circle cx="110" cy="40" r="1.6" /><circle cx="138" cy="12" r="2.2" /><circle cx="92" cy="84" r="1.5" /></g>
        </svg>
        {shoot && <span className="shoot" aria-hidden="true" key={shoot} />}
        {/* Phone menu: pinned to the top of the screen (Kat, 2026-12-18). */}
        <Nav variant="bar" />
        <div className="column">
          <header style={{ display: "flex", flexDirection: "column", gap: 14, padding: "20px 22px 6px" }}>
            {actions ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <span className="mobile-logo"><Logo /></span>
                <span style={{ display: "flex", gap: 8, marginLeft: "auto" }}>{actions}</span>
              </div>
            ) : <span className="mobile-logo"><Logo /></span>}
            {/* No visible page title (Kat, 2026-12-18): the menu already says where you are.
                The heading stays for screen readers. */}
            <h1 className="sr-only">{title}</h1>
            {tradition && onTradition && (
              <div style={{ display: "flex", justifyContent: "center" }}>
                <TraditionToggle tradition={tradition} onTradition={onTradition} />
              </div>
            )}
            {sub && <p style={{ margin: 0, font: "400 12px/1.5 var(--body)", color: "var(--muted)" }}>{sub}</p>}
          </header>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Western / Vedic switch. */
export function TraditionToggle({ tradition, onTradition }: { tradition: Tradition; onTradition: (t: Tradition) => void }) {
  return (
    <div role="group" aria-label="Tradition" className="toggle">
      <button type="button" aria-pressed={tradition === "western"} onClick={() => onTradition("western")}>Western</button>
      <button type="button" aria-pressed={tradition === "vedic"} onClick={() => onTradition("vedic")}>Vedic</button>
    </div>
  );
}

export function Loading({ text = "Reading the sky…" }: { text?: string }) {
  return (
    <main className="main" aria-busy="true">
      <p className="muted" style={{ textAlign: "center", padding: "120px 0" }}>{text}</p>
    </main>
  );
}

export function EngineError({ error }: { error: string }) {
  return (
    <main className="main"><div className="card" role="alert">
      <p className="label">Can’t reach the chart engine</p>
      <p style={{ margin: 0 }}>{error}. Start it with <code>uvicorn bv_engine.api:app</code> in the engine folder.</p>
    </div></main>
  );
}
