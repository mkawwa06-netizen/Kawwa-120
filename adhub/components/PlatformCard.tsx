"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PlatformCard({ platform, label, connected, expired, missing, lastSync, canManage, canSync }: { platform: "google" | "meta" | "tiktok"; label: string; connected: boolean; expired?: boolean; missing: string[]; lastSync?: string; canManage: boolean; canSync: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function sync() {
    setBusy(true); setMsg(null);
    const r = await fetch(`/api/${platform}/sync`, { method: "POST" });
    const j = await r.json();
    setMsg(r.ok ? { ok: true, text: `Fertig. ${j.synced} Kampagnen aktualisiert.` } : { ok: false, text: `Das hat nicht geklappt: ${j.error}` });
    setBusy(false);
    if (r.ok) router.refresh();
  }
  async function disconnect() {
    await fetch(`/api/${platform}/disconnect`, { method: "POST" });
    router.refresh();
  }

  if (missing.length)
    return (
      <>
        <p className="small" style={{ margin: 0 }}>Das ist noch nicht eingerichtet. Bitte melde dich bei der Person, die AdHub für dich betreut.</p>
        <details className="admin">
          <summary>Für Administratoren</summary>
          Diese Einstellungen fehlen in <code>.env.local</code>: <code>{missing.join(", ")}</code> (siehe <code>.env.example</code>).
        </details>
      </>
    );
  if (!connected || expired)
    return !canManage ? <p className="small" style={{ margin: 0 }}>Noch nicht verbunden. Bitte einen Inhaber, das Konto zu verbinden.</p> : (
      <>
        {expired && <p style={{ color: "var(--warn)", margin: 0 }}>Die Verbindung ist abgelaufen. Bitte verbinde dein Konto neu.</p>}
        <a href={`/api/${platform}/connect`}><button className="primary">{expired ? "Neu verbinden" : `Mit ${label} verbinden`}</button></a>
        <p className="small" style={{ margin: 0 }}>Du meldest dich bei {label} an und erlaubst AdHub, deine Zahlen zu lesen. AdHub ändert nichts an deinen Anzeigen.</p>
      </>
    );
  return (
    <>
      <p style={{ margin: 0, color: "var(--ok)" }}><b>✓ Verbunden</b></p>
      <p className="small" style={{ margin: 0 }}>{lastSync ? `Zuletzt aktualisiert: ${new Date(lastSync).toLocaleString("de-DE")}` : "Noch nicht aktualisiert."} Die Zahlen werden automatisch aktuell gehalten.</p>
      <div className="row">
        {canSync && <button className="primary" onClick={sync} disabled={busy}>{busy ? "Einen Moment …" : "Jetzt aktualisieren"}</button>}
        {canManage && <button onClick={disconnect}>Verbindung trennen</button>}
      </div>
      {msg && <p role="status" style={{ margin: 0, color: msg.ok ? "var(--ok)" : "#dc2626" }}>{msg.text}</p>}
    </>
  );
}
