/** Small fetch helper for the chart engine (proxied under /api). */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api${path}`, init);
  if (r.status === 401 && typeof window !== "undefined") {
    // Signed out (or removed, or a new password): back to the sign-in page.
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }
  if (!r.ok) {
    let detail = "";
    try {
      const body = await r.json();
      detail = typeof body.detail === "string" ? body.detail : "";
    } catch { /* not JSON */ }
    throw new Error(detail || `The chart engine answered ${r.status}`);
  }
  return r.status === 204 ? (undefined as T) : r.json();
}

export function fmtMonth(iso: string) {
  return new Date(iso.slice(0, 10) + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function fmtDay(iso: string) {
  return new Date(iso.slice(0, 10) + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
