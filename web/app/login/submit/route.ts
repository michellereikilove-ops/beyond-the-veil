import { NextResponse } from "next/server";
import { GATE_COOKIE, gateToken, safeNext } from "@/lib/gate";

export async function POST(request: Request) {
  const form = await request.formData();
  const next = safeNext(String(form.get("next") ?? "/"));
  const password = process.env.BV_PASSWORD;
  const given = String(form.get("password") ?? "");
  const base = new URL(request.url);
  // Behind a host's proxy, build redirects from the forwarded host so they stay on the public URL.
  const host = request.headers.get("x-forwarded-host") ?? base.host;
  const proto = request.headers.get("x-forwarded-proto") ?? base.protocol.replace(":", "");
  const origin = `${proto}://${host}`;

  if (!password || given !== password) {
    return NextResponse.redirect(`${origin}/login?error=1&next=${encodeURIComponent(next)}`, 303);
  }
  const res = NextResponse.redirect(`${origin}${next}`, 303);
  res.cookies.set(GATE_COOKIE, await gateToken(password), {
    httpOnly: true, sameSite: "lax", secure: proto === "https", path: "/", maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
