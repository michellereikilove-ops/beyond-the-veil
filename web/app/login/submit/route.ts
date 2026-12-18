import { NextResponse } from "next/server";
import { ENGINE_URL, OWNER, safeNext, SESSION_COOKIE, signSession, type Session } from "@/lib/gate";

/** Relative redirects keep the browser on the address it used (localhost or a Tailscale https name). */
function goTo(location: string) {
  return new NextResponse(null, { status: 303, headers: { Location: location } });
}

async function member(name: string, password: string): Promise<Session | null> {
  if (!name) return null;
  try {
    const r = await fetch(`${ENGINE_URL}/api/internal/verify`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password }), cache: "no-store",
    });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const form = await request.formData();
  const next = safeNext(String(form.get("next") ?? "/"));
  const appPassword = process.env.BV_PASSWORD;
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const given = String(form.get("password") ?? "").slice(0, 200);

  // A member's own name and password first; otherwise the app password signs in the owner.
  const session = appPassword ? (await member(name, given)) ?? (given === appPassword ? OWNER : null) : null;
  if (!appPassword || !session) {
    return goTo(`/login?error=1&next=${encodeURIComponent(next)}`);
  }
  const res = goTo(next);
  res.cookies.set(SESSION_COOKIE, await signSession(appPassword, { slug: session.slug, stamp: session.stamp }), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
