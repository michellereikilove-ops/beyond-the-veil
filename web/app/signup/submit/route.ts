import { NextResponse } from "next/server";
import { ENGINE_URL, safeNext, SESSION_COOKIE, signSession, type Session } from "@/lib/gate";

function goTo(location: string) {
  return new NextResponse(null, { status: 303, headers: { Location: location } });
}

/** Self sign-up with the owner's invite code; signs the new person straight in. */
export async function POST(request: Request) {
  const form = await request.formData();
  const next = safeNext(String(form.get("next") ?? "/"));
  const appPassword = process.env.BV_PASSWORD;
  const fail = (msg: string) => goTo(`/signup?error=${encodeURIComponent(msg)}&next=${encodeURIComponent(next)}`);
  if (!appPassword) return goTo("/");

  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const code = String(form.get("code") ?? "").trim();
  if (password.length < 6) return fail("Choose a password of 6 or more characters");

  let r: Response;
  try {
    r = await fetch(`${ENGINE_URL}/api/internal/signup`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password, code }), cache: "no-store",
    });
  } catch {
    return fail("The app is still starting. Try again in a minute");
  }
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    return fail(typeof body.detail === "string" ? body.detail : "Check your name has a letter or number in it");
  }
  const s: Session = await r.json();
  const res = goTo("/welcome");
  res.cookies.set(SESSION_COOKIE, await signSession(appPassword, { slug: s.slug, stamp: s.stamp }), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
