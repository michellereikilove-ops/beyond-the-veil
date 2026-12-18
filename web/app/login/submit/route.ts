import { NextResponse } from "next/server";
import { GATE_COOKIE, gateToken, safeNext } from "@/lib/gate";

/** Relative redirects keep the browser on the address it used (localhost or a Tailscale https name). */
function goTo(location: string) {
  return new NextResponse(null, { status: 303, headers: { Location: location } });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const next = safeNext(String(form.get("next") ?? "/"));
  const password = process.env.BV_PASSWORD;
  const given = String(form.get("password") ?? "");

  if (!password || given !== password) {
    return goTo(`/login?error=1&next=${encodeURIComponent(next)}`);
  }
  const res = goTo(next);
  res.cookies.set(GATE_COOKIE, await gateToken(password), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
