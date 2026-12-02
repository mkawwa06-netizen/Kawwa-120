import { listCampaigns } from "@/lib/store";
import { PLATFORMS, Platform } from "@/lib/types";
import { eur } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Platforms() {
  const all = await listCampaigns();
  return (
    <>
      <h1>Plattformen</h1>
      <p style={{ color: "var(--muted)" }}>Hier laufen später die API-Anbindungen zusammen. Aktuell werden Demodaten verwendet.</p>
      <div className="grid">
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => {
          const l = all.filter((c) => c.platform === p);
          return (
            <div className="card" key={p}>
              <div><span className="dot" style={{ background: PLATFORMS[p].color }} /><b>{PLATFORMS[p].label}</b></div>
              <p style={{ margin: "8px 0", color: "var(--muted)" }}>{l.length} Kampagnen · {eur(l.reduce((a, c) => a + c.spend, 0))} Ausgaben</p>
              <button disabled title="Noch nicht implementiert">Konto verbinden (bald)</button>
            </div>
          );
        })}
      </div>
    </>
  );
}
