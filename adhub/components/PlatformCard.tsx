"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PlatformCard({ platform, label, connected, expired, missing, lastSync }: { platform: "google" | "meta" | "tiktok"; label: string; connected: boolean; expired?: boolean; missing: string[]; lastSync?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function sync() {
    setBusy(true); setMsg("");
    const r = await fetch(`/api/${platform}/sync`, { method: "POST" });
    const j = await r.json();
    setMsg(r.ok ? `${j.synced} Kampagnen synchronisiert.` : j.error);
    setBusy(false);
    if (r.ok) router.refresh();
  }
  async function disconnect() {
    await fetch(`/api/${platform}/disconnect`, { method: "POST" });
    router.refresh();
  }

  if (missing.length)
    return <p style={{ color: "var(--warn)", fontSize: 13 }}>Einrichtung nötig: <code>{missing.join(", ")}</code> in <code>.env.local</code> setzen (siehe <code>.env.example</code>).</p>;
  if (!connected || expired) return <>{expired && <p style={{ color: "var(--warn)", fontSize: 13 }}>Zugang abgelaufen.</p>}<a href={`/api/${platform}/connect`}><button className="primary">{expired ? "Erneut" : "Mit"} {label} verbinden</button></a></>;
  return (
    <>
      <div className="row" style={{ marginBottom: 6 }}>
        <button className="primary" onClick={sync} disabled={busy}>{busy ? "Synchronisiere …" : "Jetzt synchronisieren"}</button>
        <button onClick={disconnect}>Trennen</button>
      </div>
      <div style={{ fontSize: 13, color: "var(--muted)" }}>
        Verbunden{lastSync ? ` · letzter Sync ${new Date(lastSync).toLocaleString("de-DE")}` : " · noch nicht synchronisiert"}
      </div>
      {msg && <div style={{ fontSize: 13 }}>{msg}</div>}
    </>
  );
}
