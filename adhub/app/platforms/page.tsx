import { listCampaigns } from "@/lib/store";
import { PLATFORMS, Platform } from "@/lib/types";
import { eur } from "@/lib/format";
import PlatformCard from "@/components/PlatformCard";
import * as google from "@/lib/google";
import * as meta from "@/lib/meta";
import * as tiktok from "@/lib/tiktok";

export const dynamic = "force-dynamic";

export default async function Platforms({ searchParams }: { searchParams: { error?: string; connected?: string } }) {
  const all = await listCampaigns();
  const g = await google.getTokens();
  const m = await meta.getTokens();
  const t = await tiktok.getTokens();
  return (
    <>
      <h1>Plattformen</h1>
      <p style={{ color: "var(--muted)" }}>Google (inkl. YouTube-Videokampagnen), Meta und TikTok sind anbindbar, die übrigen Plattformen zeigen noch Demodaten.</p>
      {searchParams.error && <p style={{ color: "#dc2626" }}>Fehler: {searchParams.error}</p>}
      {searchParams.connected && <p style={{ color: "var(--ok)" }}>{({ meta: "Meta", tiktok: "TikTok" } as Record<string, string>)[searchParams.connected] ?? "Google"} erfolgreich verbunden.</p>}
      <div className="grid">
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => {
          const l = all.filter((c) => c.platform === p);
          return (
            <div className="card" key={p}>
              <div><span className="dot" style={{ background: PLATFORMS[p].color }} /><b>{PLATFORMS[p].label}</b></div>
              <p style={{ margin: "8px 0", color: "var(--muted)" }}>{l.length} Kampagnen · {eur(l.reduce((a, c) => a + c.spend, 0))} Ausgaben</p>
              {p === "google"
                ? <PlatformCard platform="google" label="Google" connected={!!g} missing={google.missingConfig()} lastSync={g?.lastSync} />
                : p === "meta"
                ? <PlatformCard platform="meta" label="Meta" connected={!!m} expired={meta.isExpired(m)} missing={meta.missingConfig()} lastSync={m?.lastSync} />
                : p === "tiktok"
                ? <PlatformCard platform="tiktok" label="TikTok" connected={!!t} missing={tiktok.missingConfig()} lastSync={t?.lastSync} />
                : <button disabled title="Noch nicht implementiert">Konto verbinden (bald)</button>}
            </div>
          );
        })}
      </div>
    </>
  );
}
