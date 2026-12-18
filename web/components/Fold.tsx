"use client";

/** Collapsible section: a slim card with a gold all-caps title and a small chevron
 * (the TRANSITS / ASPECTS folds on Today, Kat 2026-12-18). Used across pages. */
export function Fold({ id, title, count, open, setOpen, children }: {
  id: string; title: string; count?: number; open: boolean; setOpen: (v: boolean) => void; children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="card"
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, padding: "0 18px", color: "var(--cream)", cursor: "pointer", textAlign: "left" }}>
        <span id={id} className="label" style={{ fontSize: 13 }}>
          {title}{count !== undefined && <span style={{ color: "var(--muted)", marginLeft: 8, letterSpacing: ".08em" }}>{count}</span>}
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2" aria-hidden="true"
          style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && children}
    </section>
  );
}
