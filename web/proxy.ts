import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, gateToken } from "@/lib/gate";

/** Everything except the login page and public files needs the password cookie. */
export async function proxy(request: NextRequest) {
  const password = process.env.BV_PASSWORD;
  if (!password) return NextResponse.next();
  const cookie = request.cookies.get(GATE_COOKIE)?.value;
  if (cookie && cookie === (await gateToken(password))) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ detail: "Please sign in" }, { status: 401 });
  }
  // Show the login page in place (no redirect), so the browser stays on whatever address it
  // used: localhost, or the https Tailscale name, even when a proxy in front changes the scheme.
  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  login.searchParams.set("next", pathname + search);
  return NextResponse.rewrite(login);
}

export const config = {
  matcher: ["/((?!login|_next/static|_next/image|icon.svg|manifest.webmanifest|favicon.ico).*)"],
};
