/** Password gate for the hosted app. Off when BV_PASSWORD is not set (local use). */
export const GATE_COOKIE = "bv_gate";

export async function gateToken(password: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`beyond-the-veil:${password}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Only same-site paths, so the login page can't be used to send you elsewhere. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}
