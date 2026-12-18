/** The day's Word, large, inside the sacred-geometry halo. Used on Today and Reflect. */
export function WordHero({ word }: { word: string }) {
  return (
    <section aria-labelledby="w-h" style={{ position: "relative", isolation: "isolate", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 10, padding: "70px 0 64px" }}>
      <svg aria-hidden="true" viewBox="0 0 300 300" style={{ position: "absolute", left: "50%", top: "50%", width: 280, height: 280, transform: "translate(-50%, -50%)", zIndex: -1, opacity: 0.5 }}>
        <g fill="none" stroke="#e2b65c">
          <circle cx="150" cy="150" r="140" strokeWidth=".6" /><circle cx="150" cy="150" r="118" strokeWidth=".5" strokeDasharray="1,4" />
          <circle cx="150" cy="150" r="92" strokeWidth=".6" /><polygon points="150,10 271,220 29,220" strokeWidth=".5" />
          <polygon points="150,290 29,80 271,80" strokeWidth=".5" /><circle cx="150" cy="150" r="46" strokeWidth=".5" />
        </g>
      </svg>
      <p id="w-h" className="label">Your word</p>
      <p className="reveal" key={word} style={{ margin: 0, font: "600 64px/1 var(--display)", letterSpacing: ".06em", color: "var(--gold-light)", textShadow: "0 0 24px rgba(226,182,92,.45)", overflowWrap: "anywhere" }}>{word}</p>
      <svg width="140" height="12" viewBox="0 0 140 12" aria-hidden="true"><path d="M0 6h60M80 6h60" stroke="#e2b65c" strokeWidth="1" /><path d="M70 1l5 5-5 5-5-5z" fill="none" stroke="#e2b65c" /></svg>
    </section>
  );
}
