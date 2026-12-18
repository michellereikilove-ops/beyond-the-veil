/**
 * Sign-in for the hosted app. Off when BV_PASSWORD is not set (local use).
 *
 * The owner signs in with BV_PASSWORD; members the owner adds in Settings sign in with their
 * own name and password (checked by the engine). The session cookie holds `slug.stamp`, signed
 * with a key made from BV_PASSWORD, so changing that password signs everyone out.
 */
export const SESSION_COOKIE = "bv_session";
export const OWNER = { slug: "me", stamp: "owner" };
export const ENGINE_URL = process.env.BV_ENGINE_URL ?? "http://127.0.0.1:8000";

export type Session = { slug: string; stamp: string };

const enc = new TextEncoder();

async function key(password: string) {
  return crypto.subtle.importKey("raw", enc.encode(`beyond-the-veil-session:${password}`),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function hex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function unhex(s: string): Uint8Array | null {
  if (!/^(?:[0-9a-f]{2})+$/.test(s)) return null;
  return new Uint8Array(s.match(/../g)!.map((h) => parseInt(h, 16)));
}

export async function signSession(password: string, s: Session): Promise<string> {
  const body = `${s.slug}.${s.stamp}`;
  return `${body}.${hex(await crypto.subtle.sign("HMAC", await key(password), enc.encode(body)))}`;
}

export async function readSession(password: string, cookie: string | undefined): Promise<Session | null> {
  const parts = cookie?.split(".");
  if (!parts || parts.length !== 3) return null;
  const [slug, stamp, sig] = parts;
  const raw = unhex(sig);
  if (!raw || !/^[a-z0-9_-]{1,40}$/.test(slug) || !/^[a-z0-9]{1,40}$/.test(stamp)) return null;
  const ok = await crypto.subtle.verify("HMAC", await key(password), raw as BufferSource, enc.encode(`${slug}.${stamp}`));
  return ok ? { slug, stamp } : null;
}

/** Only same-site paths, so the login page can't be used to send you elsewhere. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}
