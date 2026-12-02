import { listCampaigns } from "@/lib/store";
import { PLATFORMS, Platform } from "@/lib/types";
import { eur } from "@/lib/format";
import GoogleCard from "@/components/GoogleCard";
import { getTokens, missingConfig } from "@/lib/google";

export const dynamic = "force-dynamic";

export default async function Platforms({ searchParams }: { searchParams: { error?: string; connected?: string } }) {
  const all = await listCampaigns();
  const g = await getTokens();
  return (
    <>
      <h1>Plattformen</h1>
      <p style={{ color: "var(--muted)" }}>Google Ads ist anbindbar, die übrigen Plattformen zeigen noch Demodaten.</p>
      {searchParams.error && <p style={{ color: "#dc2626" }}>Fehler: {searchParams.error}</p>}
      {searchParams.connected && <p style={{ color: "var(--ok)" }}>Google erfolgreich verbunden.</p>}
      <div className="grid">
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => {
          const l = all.filter((c) => c.platform === p);
          return (
            <div className="card" key={p}>
              <div><span className="dot" style={{ background: PLATFORMS[p].color }} /><b>{PLATFORMS[p].label}</b></div>
              <p style={{ margin: "8px 0", color: "var(--muted)" }}>{l.length} Kampagnen · {eur(l.reduce((a, c) => a + c.spend, 0))} Ausgaben</p>
              {p === "google"
                ? <GoogleCard connected={!!g} missing={missingConfig()} lastSync={g?.lastSync} />
                : <button disabled title="Noch nicht implementiert">Konto verbinden (bald)</button>}
            </div>
          );
        })}
      </div>
    </>
  );
}
