import { safeNext } from "@/lib/gate";

export const metadata = { title: "Sign in · BEYONDtheVEIL" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <main className="sky welcome">
      <form method="post" action="/login/submit" style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%", maxWidth: 340, padding: 24, textAlign: "center" }}>
        <h1 style={{ margin: 0, font: "600 30px/1.1 var(--display)", color: "var(--cream)" }}>
          BEYOND<span style={{ fontStyle: "italic", color: "var(--gold)" }}>the</span>VEIL
        </h1>
        <p style={{ margin: 0, font: "400 14px var(--body)", color: "var(--muted)" }}>This sky is private. Enter your password.</p>
        <input type="hidden" name="next" value={safeNext(next)} />
        <label style={{ display: "flex", flexDirection: "column", gap: 6, textAlign: "left", font: "500 13px var(--body)", color: "var(--text)" }}>
          Password
          <input name="password" type="password" autoComplete="current-password" required autoFocus
            style={{ minHeight: 44, padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(226,182,92,.35)", background: "rgba(6,11,22,.7)", color: "var(--cream)", font: "400 15px var(--body)" }} />
        </label>
        {error && <p role="alert" style={{ margin: 0, color: "#f0a0a0", font: "500 13px var(--body)" }}>That password didn’t match.</p>}
        <button type="submit" className="btn-gold">Enter</button>
      </form>
    </main>
  );
}
