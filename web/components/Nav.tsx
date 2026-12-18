const ICONS: Record<string, React.ReactNode> = {
  Today: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></>,
  Chart: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M12 3v18M3 12h18" /></>,
  Synastry: <><circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" /></>,
  Calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  Forecast: <><path d="M3 17l5-5 4 4 8-8" /><path d="M15 8h5v5" /></>,
  Guide: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5M8 7h7" /></>,
};
const TABS = ["Today", "Chart", "Synastry", "Calendar", "Forecast", "Guide"];

function Icon({ name }: { name: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{ICONS[name]}</svg>
  );
}

/** Only Today is built in milestone 1; the other tabs show as coming soon. */
export function Nav({ variant }: { variant: "bar" | "rail" }) {
  return (
    <nav aria-label="Main" className={variant === "bar" ? "nav" : "rail"}>
      {variant === "rail" && <Logo />}
      {TABS.map((t) =>
        t === "Today" ? (
          <a key={t} href="/" aria-current="page"><Icon name={t} /><span>{t}</span></a>
        ) : (
          <span key={t} className="navitem" title="Coming in a later milestone"><Icon name={t} /><span>{t}</span></span>
        ),
      )}
    </nav>
  );
}

export function Logo() {
  return (
    <span style={{ font: "600 18px var(--display)", letterSpacing: ".2em", color: "var(--gold)", padding: "0 0 18px" }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" style={{ marginRight: 6, verticalAlign: -1 }}>
        <path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill="#f3d48f" />
      </svg>
      BEYOND<span style={{ fontStyle: "italic", letterSpacing: ".05em" }}>the</span>VEIL
    </span>
  );
}
