import { promises as fs } from "fs";
import path from "path";
import { Campaign } from "./types";
import { HISTORY_DAYS, daysAgo } from "./range";

const FILE = path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "store.json");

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

async function read(): Promise<Campaign[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    const seeded = withDemoDaily(SEED);
    await write(seeded);
    return seeded;
  }
}
/** Atomar schreiben (temporäre Datei + rename), damit ein Absturz die Datei nie halb beschreibt. */
async function write(list: Campaign[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(list, null, 2));
  await fs.rename(tmp, FILE);
}

/** Schreibvorgänge nacheinander ausführen, damit parallele Änderungen (Sync + Nutzer) sich nicht überschreiben. */
let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

export const listCampaigns = read;
export const createCampaign = (c: Omit<Campaign, "id">) => locked(async () => {
  const list = await read();
  const created = { ...c, id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) };
  await write([created, ...list]);
  return created;
});
export const updateCampaign = (id: string, patch: Partial<Campaign>) => locked(async () => {
  const list = await read();
  const i = list.findIndex((c) => c.id === id);
  if (i < 0) return null;
  list[i] = { ...list[i], ...patch, id };
  await write(list);
  return list[i];
});
export const deleteCampaign = (id: string) => locked(async () => {
  const list = await read();
  await write(list.filter((c) => c.id !== id));
});

/** Ersetzt alle Kampagnen der genannten Plattformen (auch Demodaten) durch die synchronisierten. */
export const replacePlatformCampaigns = (platforms: Campaign["platform"][], fresh: Campaign[]) => locked(async () => {
  const list = await read();
  await write([...fresh, ...list.filter((c) => !platforms.includes(c.platform))]);
});
