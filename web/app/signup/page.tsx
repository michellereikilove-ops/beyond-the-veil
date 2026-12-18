import { safeNext } from "@/lib/gate";

export const metadata = { title: "Create your login · BEYONDtheVEIL" };

const input = { minHeight: 44, padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(226,182,92,.35)", background: "rgba(6,11,22,.7)", color: "var(--cream)", font: "400 15px var(--body)" } as const;
const label = { display: "flex", flexDirection: "column", gap: 6, textAlign: "left", font: "500 13px var(--body)", color: "var(--text)" } as const;

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <main className="sky welcome">
      <form method="post" action="/signup/submit" style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%", maxWidth: 340, padding: 24, textAlign: "center" }}>
        <h1 style={{ margin: 0, font: "600 30px/1.1 var(--display)", color: "var(--cream)" }}>
          BEYOND<span style={{ fontStyle: "italic", color: "var(--gold)" }}>the</span>VEIL
        </h1>
        <p style={{ margin: 0, font: "400 14px/1.5 var(--body)", color: "var(--muted)" }}>Create your own login. You’ll need the invite code you were given.</p>
        <input type="hidden" name="next" value={safeNext(next)} />
        <label style={label}>
          Your name
          <input name="name" type="text" autoComplete="username" autoCapitalize="words" required autoFocus maxLength={40} style={input} />
        </label>
        <label style={label}>
          Choose a password (6 or more characters)
          <input name="password" type="password" autoComplete="new-password" required minLength={6} maxLength={200} style={input} />
        </label>
        <label style={label}>
          Invite code
          <input name="code" type="text" autoComplete="off" autoCapitalize="none" required maxLength={60} style={input} />
        </label>
        {error && <p role="alert" style={{ margin: 0, color: "#f0a0a0", font: "500 13px var(--body)" }}>{error.slice(0, 120)}.</p>}
        <button type="submit" className="btn-gold">Create login</button>
        <a href={`/login?next=${encodeURIComponent(safeNext(next))}`} style={{ font: "500 13px var(--body)", color: "var(--gold)" }}>I already have a login</a>
      </form>
    </main>
  );
}
