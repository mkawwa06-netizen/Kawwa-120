import { listCampaigns } from "@/lib/store";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { PLATFORMS, Platform } from "@/lib/types";
import { eur } from "@/lib/format";
import PlatformCard from "@/components/PlatformCard";
import * as google from "@/lib/google";
import * as meta from "@/lib/meta";
import * as tiktok from "@/lib/tiktok";

export const dynamic = "force-dynamic";

const NAMES: Record<string, string> = { google: "Google", meta: "Meta", tiktok: "TikTok" };

export default async function Platforms({ searchParams }: { searchParams: { error?: string; connected?: string } }) {
  const s = await requireSession();
  const all = await listCampaigns(s.org.id);
  const g = await google.getTokens(s.org.id);
  const m = await meta.getTokens(s.org.id);
  const t = await tiktok.getTokens(s.org.id);
  const owner = can(s.role, "owner");
  const canSync = can(s.role, "member");

  return (
    <>
      <h1>Konten verbinden</h1>
      {!owner && <div className="notice">Nur Inhaber können Konten verbinden oder trennen. Du kannst die Zahlen ansehen{canSync ? " und aktualisieren" : ""}.</div>}
      <p className="lead">Verbinde deine Werbekonten, dann holt AdHub deine Zahlen automatisch und zeigt alles an einem Ort.</p>
      {searchParams.error && <div className="notice" role="alert" style={{ borderColor: "#dc2626" }}>Das hat nicht geklappt: {searchParams.error}</div>}
      {searchParams.connected && <div className="notice" role="status" style={{ borderColor: "var(--ok)" }}>✓ {NAMES[searchParams.connected] ?? "Konto"} ist jetzt verbunden. Tippe auf „Jetzt aktualisieren“, um die Zahlen zu laden.</div>}
      <div className="grid4">
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => {
          const l = all.filter((c) => c.platform === p);
          return (
            <div className="card" key={p} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><span className="dot" style={{ background: PLATFORMS[p].color }} /><b>{PLATFORMS[p].label}</b></div>
              <p className="small" style={{ margin: 0 }}>{l.length} {l.length === 1 ? "Kampagne" : "Kampagnen"} · {eur(l.reduce((a, c) => a + c.spend, 0))} Ausgaben</p>
              {p === "google" ? <PlatformCard canManage={owner} canSync={canSync} platform="google" label="Google" connected={!!g} missing={google.missingConfig()} lastSync={g?.lastSync} />
                : p === "meta" ? <PlatformCard canManage={owner} canSync={canSync} platform="meta" label="Meta" connected={!!m} expired={meta.isExpired(m)} missing={meta.missingConfig()} lastSync={m?.lastSync} />
                : p === "tiktok" ? <PlatformCard canManage={owner} canSync={canSync} platform="tiktok" label="TikTok" connected={!!t} missing={tiktok.missingConfig()} lastSync={t?.lastSync} />
                : p === "youtube" ? <p className="small" style={{ margin: 0 }}>YouTube-Anzeigen kommen automatisch mit deinem Google-Konto.</p>
                : <p className="small" style={{ margin: 0 }}>Kommt bald.</p>}
            </div>
          );
        })}
      </div>
    </>
  );
}
