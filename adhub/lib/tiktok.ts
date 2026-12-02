import { promises as fs } from "fs";
import path from "path";
import type { Campaign, DailyMetric, Status } from "./types";
import { HISTORY_DAYS, daysAgo } from "./range";

const TOKEN_FILE = path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "tiktok.json");
const env = (k: string) => process.env[k]?.trim() || "";
const appUrl = () => env("APP_URL") || "http://localhost:3000";
export const redirectUri = () => `${appUrl()}/api/tiktok/callback`;
const API = "https://business-api.tiktok.com/open_api/v1.3";

export function missingConfig(): string[] {
  return ["TIKTOK_APP_ID", "TIKTOK_APP_SECRET", "TIKTOK_ADVERTISER_ID"].filter((k) => !env(k));
}

interface Tokens { access_token: string; connectedAt: string; lastSync?: string }

export async function getTokens(): Promise<Tokens | null> {
  try { return JSON.parse(await fs.readFile(TOKEN_FILE, "utf8")); } catch { return null; }
}
async function saveTokens(t: Tokens) {
  await fs.mkdir(path.dirname(TOKEN_FILE), { recursive: true });
  await fs.writeFile(TOKEN_FILE, JSON.stringify(t), { mode: 0o600 });
}
export async function clearTokens() { await fs.rm(TOKEN_FILE, { force: true }); }
export async function markSynced() {
  const t = await getTokens();
  if (t) await saveTokens({ ...t, lastSync: new Date().toISOString() });
}
// TikTok-Zugriffstoken laufen nicht automatisch ab; bei Widerruf meldet die API einen Fehler.
export const isExpired = (_: Tokens | null) => false;

export function authUrl(state: string) {
  const p = new URLSearchParams({ app_id: env("TIKTOK_APP_ID"), state, redirect_uri: redirectUri() });
  return `https://business-api.tiktok.com/portal/auth?${p}`;
}

async function call(method: "GET" | "POST", endpoint: string, token: string | null, params: Record<string, unknown>) {
  const url = new URL(API + endpoint);
  const init: RequestInit = { method, headers: { "Content-Type": "application/json", ...(token ? { "Access-Token": token } : {}) } };
  if (method === "GET") for (const [k, v] of Object.entries(params)) url.searchParams.set(k, typeof v === "string" ? v : JSON.stringify(v));
  else init.body = JSON.stringify(params);
  const r = await fetch(url, init);
  const j = await r.json();
  if (!r.ok || j.code !== 0) throw new Error(`TikTok API: ${j.message || r.status}`);
  return j.data;
}

export async function connectWithCode(authCode: string) {
  const d = await call("POST", "/oauth2/access_token/", null, { app_id: env("TIKTOK_APP_ID"), secret: env("TIKTOK_APP_SECRET"), auth_code: authCode });
  await saveTokens({ access_token: d.access_token, connectedAt: new Date().toISOString() });
}

const STATUS: Record<string, Status> = { ENABLE: "active", DISABLE: "paused", DELETE: "ended" };

/** Alle Seiten einer Listen-Antwort einsammeln. */
async function paged(endpoint: string, token: string, params: Record<string, unknown>) {
  const rows: any[] = [];
  for (let page = 1; ; page++) {
    const d = await call("GET", endpoint, token, { ...params, page, page_size: 1000 });
    rows.push(...(d.list ?? []));
    if (page >= (d.page_info?.total_page ?? 1)) break;
  }
  return rows;
}

const METRICS = ["spend", "impressions", "clicks", "conversion"];
const toTotals = (m: Record<string, string>) => ({
  spend: Number(m.spend ?? 0), impressions: Number(m.impressions ?? 0), clicks: Number(m.clicks ?? 0), conversions: Number(m.conversion ?? 0),
});

export async function fetchCampaigns(): Promise<Campaign[]> {
  const t = await getTokens();
  if (!t) throw new Error("TikTok ist nicht verbunden.");
  const advertiser_id = env("TIKTOK_ADVERTISER_ID");
  const report = { advertiser_id, report_type: "BASIC", data_level: "AUCTION_CAMPAIGN", metrics: METRICS };

  const campaigns = await paged("/campaign/get/", t.access_token, {
    advertiser_id,
    fields: ["campaign_id", "campaign_name", "operation_status", "budget", "budget_mode", "create_time"],
  });

  // Gesamtwerte über die Laufzeit
  const lifetime = new Map<string, ReturnType<typeof toTotals>>();
  for (const r of await paged("/report/integrated/get/", t.access_token, { ...report, dimensions: ["campaign_id"], query_lifetime: true }))
    lifetime.set(r.dimensions.campaign_id, toTotals(r.metrics));

  // Tageswerte: das Tagesraster erlaubt pro Abfrage nur 30 Tage → in Blöcken holen
  const daily = new Map<string, DailyMetric[]>();
  for (let end = 0; end < HISTORY_DAYS; end += 30) {
    const start_date = daysAgo(Math.min(end + 29, HISTORY_DAYS - 1));
    const end_date = daysAgo(end);
    for (const r of await paged("/report/integrated/get/", t.access_token, { ...report, dimensions: ["campaign_id", "stat_time_day"], start_date, end_date })) {
      const id = r.dimensions.campaign_id;
      const list = daily.get(id) ?? [];
      list.push({ date: String(r.dimensions.stat_time_day).slice(0, 10), ...toTotals(r.metrics) });
      daily.set(id, list);
    }
  }

  return campaigns
    .filter((c) => c.operation_status !== "DELETE")
    .map((c) => {
      const tot = lifetime.get(c.campaign_id) ?? { spend: 0, impressions: 0, clicks: 0, conversions: 0 };
      return {
        id: `t_${c.campaign_id}`,
        name: c.campaign_name,
        platform: "tiktok" as const,
        status: STATUS[c.operation_status] ?? "draft",
        budget: Number(c.budget ?? 0), // Währung des Werbekontos, hier als EUR angenommen
        budgetPeriod: c.budget_mode === "BUDGET_MODE_DAY" ? ("daily" as const) : ("total" as const),
        ...tot,
        conversions: Math.round(tot.conversions),
        startDate: String(c.create_time ?? "").slice(0, 10) || daysAgo(0),
        endDate: null,
        daily: (daily.get(c.campaign_id) ?? []).sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
}
