import * as google from "./google";
import * as meta from "./meta";
import * as tiktok from "./tiktok";
import { replacePlatformCampaigns } from "./store";
import type { Platform } from "./types";

const connectors = { google, meta, tiktok } as const;
/** Welche Plattformen ein Konnektor abdeckt (YouTube-Anzeigen laufen über Google Ads). */
const covers: Record<keyof typeof connectors, Platform[]> = { google: ["google", "youtube"], meta: ["meta"], tiktok: ["tiktok"] };
type Connected = keyof typeof connectors;

export interface SyncResult { platform: Connected; ok: boolean; synced?: number; error?: string; skipped?: string }

export async function syncPlatform(platform: Connected): Promise<SyncResult> {
  const c = connectors[platform];
  if (c.missingConfig().length) return { platform, ok: false, skipped: "nicht konfiguriert" };
  if (!(await c.getTokens())) return { platform, ok: false, skipped: "nicht verbunden" };
  try {
    const campaigns = await c.fetchCampaigns();
    await replacePlatformCampaigns(covers[platform], campaigns);
    await c.markSynced();
    return { platform, ok: true, synced: campaigns.length };
  } catch (e) {
    return { platform, ok: false, error: (e as Error).message };
  }
}

let running: Promise<SyncResult[]> | null = null;
/** Synchronisiert alle verbundenen Plattformen nacheinander; parallele Aufrufe teilen sich einen Lauf. */
export function syncAll(): Promise<SyncResult[]> {
  running ??= (async () => {
    const out: SyncResult[] = [];
    for (const p of Object.keys(connectors) as Connected[]) out.push(await syncPlatform(p));
    return out;
  })().finally(() => { running = null; });
  return running;
}
