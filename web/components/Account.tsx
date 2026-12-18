"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Me = { slug: string; owner: boolean; signed_in: boolean; name: string | null };
type Member = { slug: string; name: string; created: string };

/** Who is signed in, sign out, and (for the owner) the people who can sign in with their own chart. */
export function Account() {
  const [me, setMe] = useState<Me | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [inviteMsg, setInviteMsg] = useState("");

  const loadMembers = () => api<{ members: Member[] }>("/users").then((d) => setMembers(d.members)).catch(() => setMembers([]));

  useEffect(() => {
    api<Me>("/me").then((m) => { setMe(m); if (m.owner && m.signed_in) {
      loadMembers();
      api<{ code: string | null }>("/users/invite").then((d) => { setInvite(d.code); setCode(d.code ?? ""); }).catch(() => undefined);
    } }).catch(() => setMe(null));
  }, []);

  // Running locally without a password: nobody signs in, so there is nothing to show.
  if (!me?.signed_in) return null;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const m = await api<Member>("/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), password }) });
      const again = members.some((x) => x.slug === m.slug);
      setMsg(again ? `${m.name} has a new password. Their other devices are signed out.` : `${m.name} can now sign in with that name and password.`);
      setName(""); setPassword("");
      await loadMembers();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
    setBusy(false);
  }

  async function remove(m: Member) {
    if (!window.confirm(`Stop ${m.name} from signing in? Their birth data stays saved, so adding the same name again brings it back.`)) return;
    await api(`/users/${encodeURIComponent(m.slug)}`, { method: "DELETE" }).catch(() => undefined);
    await loadMembers();
  }

  async function saveInvite(next: string | null) {
    setInviteMsg("");
    try {
      const d = await api<{ code: string | null }>("/users/invite", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: next }) });
      setInvite(d.code); setCode(d.code ?? "");
      setInviteMsg(d.code ? "Sign-up is open with this code." : "Sign-up is closed. People already signed up keep their logins.");
    } catch {
      setInviteMsg("Use 6 or more characters for the code.");
    }
  }

  const row = { display: "flex", alignItems: "center", gap: 12, padding: "12px 16px" } as const;

  return (
    <section aria-labelledby="ac-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <p id="ac-h" className="label">Account</p>
      <div className="card" style={{ ...row, flexDirection: "row" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>Signed in as {me.owner ? "the owner" : me.name}</div>
          <div className="muted" style={{ font: "400 12px var(--body)" }}>{me.owner ? "You signed in with the app password." : "Your chart, people and readings are yours alone."}</div>
        </div>
        <form method="post" action="/logout"><button type="submit" className="link-btn">Sign out</button></form>
      </div>

      {me.owner && (
        <>
          <p className="label" style={{ marginTop: 8 }}>Let people create their own login</p>
          <form onSubmit={(e) => { e.preventDefault(); saveInvite(code.trim()); }} className="card" style={{ padding: "14px 16px", gap: 10 }}>
            <div className="muted" style={{ font: "400 13px/1.5 var(--body)" }}>
              {invite ? "Sign-up is open. Share the app link and this code; people tap “Create your login” on the sign-in page." : "Sign-up is closed. Choose a code to open it, then share the app link and the code."}
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "500 13px var(--body)" }}>
              Invite code (6 or more characters)
              <input className="field" value={code} onChange={(e) => setCode(e.target.value)} minLength={6} maxLength={60} required autoComplete="off" />
            </label>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <button type="submit" className="btn-gold" style={{ flex: 1 }}>{invite ? "Change code" : "Open sign-up"}</button>
              {invite && <button type="button" className="link-btn" onClick={() => saveInvite(null)}>Close sign-up</button>}
            </div>
            {inviteMsg && <p role="status" style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--text)" }}>{inviteMsg}</p>}
          </form>

          <p className="label" style={{ marginTop: 8 }}>Who can sign in</p>
          {members.length === 0 && <p className="muted" style={{ margin: 0, font: "400 13px/1.5 var(--body)" }}>Only you so far. Add someone and they get their own chart, people and readings.</p>}
          {members.map((m) => (
            <div key={m.slug} className="card" style={{ ...row, flexDirection: "row" }}>
              <div style={{ flex: 1, font: "600 14px var(--body)", color: "var(--cream)" }}>{m.name}</div>
              <button type="button" className="link-btn" onClick={() => remove(m)}>Remove</button>
            </div>
          ))}
          <form onSubmit={add} className="card" style={{ padding: "14px 16px", gap: 10 }}>
            <div style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>Add someone, or change their password</div>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "500 13px var(--body)" }}>
              Name
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required autoComplete="off" />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "500 13px var(--body)" }}>
              Password (6 or more characters)
              <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required autoComplete="new-password" />
            </label>
            <button type="submit" className="btn-gold" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
            {msg && <p role="status" style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--text)" }}>{msg}</p>}
          </form>
          <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)" }}>
            They sign in with their name and the password you set here, then enter their own birth data. You keep signing in with the app password.
          </p>
        </>
      )}
    </section>
  );
}
