"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROLE_HELP, ROLE_LABEL, Role } from "@/lib/roles";

interface M { id: string; name: string; email: string; role: Role }
interface I { token: string; email: string; role: Role; expiresAt: string }

export default function TeamManager({ members, invites, meId, isOwner, limit, used }: { members: M[]; invites: I[]; meId: string; isOwner: boolean; limit: number; used: number }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState("");

  const linkFor = (t: string) => `${location.origin}/einladung/${t}`;
  async function call(url: string, init: RequestInit) {
    const r = await fetch(url, init);
    if (r.ok) { router.refresh(); return null; }
    return ((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Das hat nicht geklappt.";
  }
  async function invite(e: React.FormEvent) {
    e.preventDefault(); setMsg(null); setLink("");
    const r = await fetch("/api/team/invite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role }) });
    const j = await r.json();
    if (!r.ok) return setMsg({ ok: false, text: j.error ?? "Das hat nicht geklappt." });
    setEmail(""); setLink(linkFor(j.token)); setMsg({ ok: true, text: "Einladung erstellt. Schicke der Person diesen Link (gültig 7 Tage):" }); router.refresh();
  }
  async function copy(t: string) {
    try { await navigator.clipboard.writeText(t); setCopied(t); } catch { /* Link bleibt zum Markieren sichtbar */ }
  }
  const fail = (e: string | null) => e && setMsg({ ok: false, text: e });

  return (
    <>
      <div className="card tw" style={{ marginBottom: 16 }}>
        <h2>Im Team ({members.length})</h2>
        <table className="rt">
          <thead><tr><th>Name</th><th>E-Mail</th><th>Rolle</th><th></th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td className="first">{m.name}{m.id === meId && <span className="tag">Das bist du</span>}</td>
                <td data-l="E-Mail">{m.email}</td>
                <td data-l="Rolle">
                  {isOwner ? (
                    <select aria-label={`Rolle von ${m.name}`} value={m.role} onChange={async (e) => fail(await call(`/api/team/members/${m.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: e.target.value }) }))}>
                      {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  ) : ROLE_LABEL[m.role]}
                </td>
                <td className="act">
                  {(isOwner || m.id === meId) && (
                    <button className="sm danger" onClick={async () => {
                      if (m.id === meId && !window.confirm("Möchtest du das Team wirklich verlassen?")) return;
                      const e = await call(`/api/team/members/${m.id}`, { method: "DELETE" });
                      if (e) fail(e); else if (m.id === meId) location.href = "/";
                    }}>{m.id === meId ? "Team verlassen" : "Entfernen"}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {invites.length > 0 && (
        <div className="card tw" style={{ marginBottom: 16 }}>
          <h2>Offene Einladungen</h2>
          <table className="rt">
            <thead><tr><th>E-Mail</th><th>Rolle</th><th>Gültig bis</th><th></th></tr></thead>
            <tbody>
              {invites.map((i) => (
                <tr key={i.token}>
                  <td className="first">{i.email}</td>
                  <td data-l="Rolle">{ROLE_LABEL[i.role]}</td>
                  <td data-l="Gültig bis">{new Date(i.expiresAt).toLocaleDateString("de-DE")}</td>
                  <td className="act">
                    <button className="sm" onClick={() => copy(linkFor(i.token))}>{copied === linkFor(i.token) ? "Kopiert ✓" : "Link kopieren"}</button>
                    {isOwner && <button className="sm danger" onClick={async () => fail(await call(`/api/team/invite/${i.token}`, { method: "DELETE" }))}>Zurückziehen</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isOwner ? (
        <form className="card" onSubmit={invite}>
          <h2>Person einladen</h2>
          <p className="small" style={{ marginTop: 0 }}>Platz im Paket: {used} von {Number.isFinite(limit) ? limit : "unbegrenzt"} belegt (inklusive offener Einladungen).</p>
          <div className="formgrid">
            <label className="field">E-Mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="kollegin@firma.de" /></label>
            <label className="field">Rolle
              <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="member">{ROLE_LABEL.member}</option>
                <option value="viewer">{ROLE_LABEL.viewer}</option>
              </select>
            </label>
            <button className="primary">Einladung erstellen</button>
          </div>
          <p className="small">{ROLE_HELP[role]}</p>
          {msg && <p role="status" style={{ color: msg.ok ? "var(--ok)" : "#dc2626" }}>{msg.text}</p>}
          {link && (
            <div className="row">
              <input readOnly value={link} style={{ flex: 1, minWidth: 220 }} onFocus={(e) => e.currentTarget.select()} aria-label="Einladungslink" />
              <button type="button" onClick={() => copy(link)}>{copied === link ? "Kopiert ✓" : "Kopieren"}</button>
            </div>
          )}
        </form>
      ) : (
        <div className="notice">Nur Inhaber können Personen einladen und Rollen ändern.</div>
      )}
      {!isOwner && msg && <p role="alert" style={{ color: "#dc2626" }}>{msg.text}</p>}
    </>
  );
}
