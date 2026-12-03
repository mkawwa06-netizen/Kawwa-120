import * as google from "./google";
import * as meta from "./meta";
import * as tiktok from "./tiktok";
import { orgsWithConnections } from "./connections";
import { replacePlatformCampaigns } from "./store";
import type { Platform } from "./types";

const connectors = { google, meta, tiktok } as const;
type Connected = keyof typeof connectors;
/** Welche Plattformen ein Konnektor abdeckt (YouTube-Anzeigen laufen über Google Ads). */
const covers: Record<Connected, Platform[]> = { google: ["google", "youtube"], meta: ["meta"], tiktok: ["tiktok"] };

export interface SyncResult { platform: Connected; ok: boolean; synced?: number; error?: string; skipped?: string }

export async function syncPlatform(orgId: string, platform: Connected): Promise<SyncResult> {
  const c = connectors[platform];
  if (c.missingConfig().length) return { platform, ok: false, skipped: "nicht konfiguriert" };
  if (!(await c.getTokens(orgId))) return { platform, ok: false, skipped: "nicht verbunden" };
  try {
    const campaigns = await c.fetchCampaigns(orgId);
    await replacePlatformCampaigns(orgId, covers[platform], campaigns);
    await c.markSynced(orgId);
    return { platform, ok: true, synced: campaigns.length };
  } catch (e) {
    return { platform, ok: false, error: (e as Error).message };
  }
}

/** Synchronisiert alle Plattformen einer Firma. */
export async function syncOrg(orgId: string): Promise<SyncResult[]> {
  const out: SyncResult[] = [];
  for (const p of Object.keys(connectors) as Connected[]) out.push(await syncPlatform(orgId, p));
  return out;
}

let running: Promise<Record<string, SyncResult[]>> | null = null;
/** Synchronisiert alle Firmen mit verbundenen Konten; parallele Aufrufe teilen sich einen Lauf. */
export function syncEverything(): Promise<Record<string, SyncResult[]>> {
  running ??= (async () => {
    const out: Record<string, SyncResult[]> = {};
    for (const orgId of orgsWithConnections()) out[orgId] = await syncOrg(orgId);
    return out;
  })().finally(() => { running = null; });
  return running;
}
