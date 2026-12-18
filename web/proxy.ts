import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE } from "@/lib/gate";

/**
 * Everything except the login page and public files needs a signed-in session. Requests to the
 * engine (/api) carry who is asking in x-bv-user / x-bv-stamp; the engine serves that person's data.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // The engine's internal routes are for the login route only, never the browser.
  if (pathname.startsWith("/api/internal")) return NextResponse.json({ detail: "Not found" }, { status: 404 });

  const headers = new Headers(request.headers);
  headers.delete("x-bv-user");
  headers.delete("x-bv-stamp");

  const password = process.env.BV_PASSWORD;
  if (!password) return NextResponse.next({ request: { headers } });

  const session = await readSession(password, request.cookies.get(SESSION_COOKIE)?.value);
  if (session) {
    headers.set("x-bv-user", session.slug);
    headers.set("x-bv-stamp", session.stamp);
    return NextResponse.next({ request: { headers } });
  }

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
  matcher: ["/((?!login|signup|_next/static|_next/image|icon.svg|manifest.webmanifest|favicon.ico).*)"],
};
