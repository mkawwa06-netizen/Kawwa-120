import { promises as fs } from "fs";
import path from "path";
import type { Campaign, DailyMetric, Status } from "./types";

const TOKEN_FILE = path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "meta.json");
const env = (k: string) => process.env[k]?.trim() || "";
const appUrl = () => env("APP_URL") || "http://localhost:3000";
export const redirectUri = () => `${appUrl()}/api/meta/callback`;
const ver = () => env("META_API_VERSION") || "v23.0";
const GRAPH = () => `https://graph.facebook.com/${ver()}`;

export function missingConfig(): string[] {
  return ["META_APP_ID", "META_APP_SECRET", "META_AD_ACCOUNT_ID"].filter((k) => !env(k));
}

interface Tokens { access_token: string; expiresAt: string | null; connectedAt: string; lastSync?: string }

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
export const isExpired = (t: Tokens | null) => !!t?.expiresAt && new Date(t.expiresAt) < new Date();

export function authUrl(state: string) {
  const p = new URLSearchParams({
    client_id: env("META_APP_ID"),
    redirect_uri: redirectUri(),
    state,
    scope: "ads_read",
    response_type: "code",
  });
  return `https://www.facebook.com/${ver()}/dialog/oauth?${p}`;
}

async function graph(pathname: string, params: Record<string, string>) {
  const r = await fetch(`${GRAPH()}${pathname}?${new URLSearchParams(params)}`);
  const j = await r.json();
  if (!r.ok) throw new Error(`Meta API: ${j.error?.message || r.status}`);
  return j;
}

export async function connectWithCode(code: string) {
  const base = { client_id: env("META_APP_ID"), client_secret: env("META_APP_SECRET") };
  const short = await graph("/oauth/access_token", { ...base, redirect_uri: redirectUri(), code });
  // Kurzlebiges Token (~1–2 h) gegen langlebiges (~60 Tage) tauschen
  const long = await graph("/oauth/access_token", { ...base, grant_type: "fb_exchange_token", fb_exchange_token: short.access_token });
  await saveTokens({
    access_token: long.access_token,
    expiresAt: long.expires_in ? new Date(Date.now() + long.expires_in * 1000).toISOString() : null,
    connectedAt: new Date().toISOString(),
  });
}

const countConversions = (actions: { action_type: string; value: string }[] = []) =>
  actions.filter((a) => CONVERSION_ACTIONS.includes(a.action_type)).reduce((s, a) => s + Number(a.value), 0);

/** Tageswerte pro Kampagne (letzte 90 Tage) über den Insights-Endpunkt. */
async function fetchDaily(acct: string, token: string) {
  const map = new Map<string, DailyMetric[]>();
  let j: any = await graph(`/${acct}/insights`, {
    access_token: token, level: "campaign", time_increment: "1", date_preset: "last_90d", limit: "500",
    fields: "campaign_id,spend,impressions,clicks,actions",
  });
  for (;;) {
    for (const r of j.data ?? []) {
      const list = map.get(r.campaign_id) ?? [];
      list.push({ date: r.date_start, spend: Number(r.spend ?? 0), impressions: Number(r.impressions ?? 0), clicks: Number(r.clicks ?? 0), conversions: countConversions(r.actions) });
      map.set(r.campaign_id, list);
    }
    if (!j.paging?.next) break;
    const res = await fetch(j.paging.next);
    j = await res.json();
    if (!res.ok) throw new Error(`Meta API: ${j.error?.message || res.status}`);
  }
  return map;
}

const STATUS: Record<string, Status> = { ACTIVE: "active", PAUSED: "paused", DELETED: "ended", ARCHIVED: "ended" };
const CONVERSION_ACTIONS = ["purchase", "offsite_conversion.fb_pixel_purchase", "lead", "offsite_conversion.fb_pixel_lead"];

export async function fetchCampaigns(): Promise<Campaign[]> {
  const t = await getTokens();
  if (!t) throw new Error("Meta ist nicht verbunden.");
  if (isExpired(t)) throw new Error("Meta-Zugang abgelaufen. Bitte erneut verbinden.");
  const acct = "act_" + env("META_AD_ACCOUNT_ID").replace(/^act_/, "");

  const history = await fetchDaily(acct, t.access_token);
  const out: Campaign[] = [];
  let url: string | null = null;
  let first = true;
  do {
    const j: any = first
      ? await graph(`/${acct}/campaigns`, {
          access_token: t.access_token,
          limit: "100",
          fields: "id,name,status,daily_budget,lifetime_budget,start_time,stop_time,insights.date_preset(maximum){spend,impressions,clicks,actions}",
        })
      : await (async () => { const r = await fetch(url!); const x = await r.json(); if (!r.ok) throw new Error(`Meta API: ${x.error?.message || r.status}`); return x; })();
    first = false;
    for (const c of j.data ?? []) {
      const ins = c.insights?.data?.[0];
      const conv = (ins?.actions ?? [])
        .filter((a: { action_type: string }) => CONVERSION_ACTIONS.includes(a.action_type))
        .reduce((s: number, a: { value: string }) => s + Number(a.value), 0);
      const daily = Number(c.daily_budget ?? 0);
      out.push({
        id: `m_${c.id}`,
        name: c.name,
        platform: "meta",
        status: STATUS[c.status] ?? "draft",
        budget: (daily || Number(c.lifetime_budget ?? 0)) / 100, // Meta liefert Nebenwährung (Cent)
        budgetPeriod: daily ? "daily" : "total",
        spend: Number(ins?.spend ?? 0),
        impressions: Number(ins?.impressions ?? 0),
        clicks: Number(ins?.clicks ?? 0),
        conversions: Math.round(conv),
        startDate: (c.start_time ?? "").slice(0, 10) || new Date().toISOString().slice(0, 10),
        endDate: c.stop_time ? c.stop_time.slice(0, 10) : null,
        daily: (history.get(String(c.id)) ?? []).sort((a, b) => a.date.localeCompare(b.date)),
      });
    }
    url = j.paging?.next ?? null;
  } while (url);
  return out;
}
