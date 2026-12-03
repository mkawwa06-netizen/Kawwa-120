import { Campaign } from "./types";
import { HISTORY_DAYS, daysAgo } from "./range";
import { db } from "./db";

const SEED: Campaign[] = [
  { id: "c1", name: "Sommer-Sale 2026", platform: "google", status: "active", budget: 5000, spend: 3120, impressions: 412000, clicks: 9800, conversions: 410, startDate: "2026-06-01", endDate: null },
  { id: "c2", name: "Retargeting Warenkorb", platform: "meta", status: "active", budget: 2500, spend: 1740, impressions: 228000, clicks: 6100, conversions: 295, startDate: "2026-07-10", endDate: null },
  { id: "c3", name: "Brand Awareness Gen Z", platform: "tiktok", status: "paused", budget: 4000, spend: 2210, impressions: 890000, clicks: 11200, conversions: 120, startDate: "2026-08-01", endDate: null },
  { id: "c4", name: "B2B Lead Gen", platform: "linkedin", status: "active", budget: 6000, spend: 4380, impressions: 96000, clicks: 1900, conversions: 88, startDate: "2026-09-05", endDate: "2026-12-31" },
  { id: "c5", name: "Produktvideo Launch", platform: "youtube", status: "ended", budget: 3000, spend: 3000, impressions: 540000, clicks: 7200, conversions: 160, startDate: "2026-05-01", endDate: "2026-06-30" },
  { id: "c6", name: "Black Friday Vorbereitung", platform: "meta", status: "draft", budget: 8000, spend: 0, impressions: 0, clicks: 0, conversions: 0, startDate: "2026-11-15", endDate: "2026-11-30" },
];

/** Erzeugt deterministische Demo-Tageswerte, passend zu den Gesamtwerten. */
function withDemoDaily(list: Campaign[]): Campaign[] {
  const today = daysAgo(0);
  return list.map((c, ci) => {
    if (c.status === "draft") return c;
    const start = new Date(c.startDate).getTime();
    const end = new Date(c.endDate && c.endDate < today ? c.endDate : today).getTime();
    const span = Math.max(1, Math.round((end - start) / 864e5) + 1);
    const daily = [];
    for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
      const date = daysAgo(i);
      if (date < c.startDate || date > (c.endDate ?? today) || (c.status === "paused" && i < 14)) continue;
      const w = 0.7 + 0.6 * Math.abs(Math.sin((i + 1) * (ci + 2.3))); // 0.7–1.3
      daily.push({
        date,
        spend: Math.round((c.spend / span) * w * 100) / 100,
        impressions: Math.round((c.impressions / span) * w),
        clicks: Math.round((c.clicks / span) * w),
        conversions: Math.round((c.conversions / span) * w),
      });
    }
    return { ...c, daily };
  });
}

type Row = { data: string };
const parse = (r: Row) => JSON.parse(r.data) as Campaign;

export async function listCampaigns(orgId: string): Promise<Campaign[]> {
  return (db().prepare("SELECT data FROM campaigns WHERE org_id = ? ORDER BY seq DESC").all(orgId) as Row[]).map(parse);
}

/** Legt Beispielkampagnen für eine neue Firma an, damit die Übersicht nicht leer ist. */
export function seedDemo(orgId: string) {
  const ins = db().prepare("INSERT INTO campaigns (org_id, id, platform, data) VALUES (?, ?, ?, ?)");
  db().transaction(() => {
    for (const c of withDemoDaily(SEED).reverse()) ins.run(orgId, c.id, c.platform, JSON.stringify(c));
  })();
}

export async function createCampaign(orgId: string, c: Omit<Campaign, "id">): Promise<Campaign> {
  const created: Campaign = { ...c, id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) };
  db().prepare("INSERT INTO campaigns (org_id, id, platform, data) VALUES (?, ?, ?, ?)").run(orgId, created.id, created.platform, JSON.stringify(created));
  return created;
}

export async function updateCampaign(orgId: string, id: string, patch: Partial<Campaign>): Promise<Campaign | null> {
  const row = db().prepare("SELECT data FROM campaigns WHERE org_id = ? AND id = ?").get(orgId, id) as Row | undefined;
  if (!row) return null;
  const next: Campaign = { ...parse(row), ...patch, id };
  db().prepare("UPDATE campaigns SET platform = ?, data = ? WHERE org_id = ? AND id = ?").run(next.platform, JSON.stringify(next), orgId, id);
  return next;
}

export async function deleteCampaign(orgId: string, id: string) {
  db().prepare("DELETE FROM campaigns WHERE org_id = ? AND id = ?").run(orgId, id);
}

/** Ersetzt alle Kampagnen der genannten Plattformen (auch Demodaten) durch die synchronisierten. */
export async function replacePlatformCampaigns(orgId: string, platforms: Campaign["platform"][], fresh: Campaign[]) {
  const del = db().prepare("DELETE FROM campaigns WHERE org_id = ? AND platform = ?");
  const ins = db().prepare("INSERT OR REPLACE INTO campaigns (org_id, id, platform, data) VALUES (?, ?, ?, ?)");
  db().transaction(() => {
    for (const p of platforms) del.run(orgId, p);
    for (const c of [...fresh].reverse()) ins.run(orgId, c.id, c.platform, JSON.stringify(c));
  })();
}
