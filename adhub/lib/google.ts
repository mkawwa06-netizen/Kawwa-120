import { clearConnection, getConnection, saveConnection } from "./connections";
import type { Campaign, DailyMetric, Status } from "./types";
import { HISTORY_DAYS, daysAgo } from "./range";

const env = (k: string) => process.env[k]?.trim() || "";
const appUrl = () => env("APP_URL") || "http://localhost:3000";
export const redirectUri = () => `${appUrl()}/api/google/callback`;
const apiVersion = () => env("GOOGLE_ADS_API_VERSION") || "v21";

export function missingConfig(): string[] {
  return ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_ADS_DEVELOPER_TOKEN", "GOOGLE_ADS_CUSTOMER_ID"].filter((k) => !env(k));
}

interface Tokens { refresh_token: string; connectedAt: string; lastSync?: string }

export async function getTokens(orgId: string): Promise<Tokens | null> { return getConnection<Tokens>(orgId, "google"); }
export async function clearTokens(orgId: string) { clearConnection(orgId, "google"); }
export async function markSynced(orgId: string) {
  const t = await getTokens(orgId);
  if (t) saveConnection(orgId, "google", { ...t, lastSync: new Date().toISOString() });
}

export function authUrl(state: string) {
  const p = new URLSearchParams({
    client_id: env("GOOGLE_CLIENT_ID"),
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "https://www.googleapis.com/auth/adwords",
    access_type: "offline",
    prompt: "consent", // erzwingt einen refresh_token
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function tokenRequest(body: Record<string, string>) {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env("GOOGLE_CLIENT_ID"), client_secret: env("GOOGLE_CLIENT_SECRET"), ...body }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Google OAuth: ${j.error_description || j.error || r.status}`);
  return j as { access_token: string; refresh_token?: string };
}

export async function connectWithCode(orgId: string, code: string) {
  const j = await tokenRequest({ code, grant_type: "authorization_code", redirect_uri: redirectUri() });
  if (!j.refresh_token) throw new Error("Kein Refresh-Token erhalten. Zugriff in deinem Google-Konto entfernen und erneut verbinden.");
  saveConnection(orgId, "google", { refresh_token: j.refresh_token, connectedAt: new Date().toISOString() } satisfies Tokens);
}

async function accessToken(orgId: string) {
  const t = await getTokens(orgId);
  if (!t) throw new Error("Google ist nicht verbunden.");
  return (await tokenRequest({ refresh_token: t.refresh_token, grant_type: "refresh_token" })).access_token;
}

const FIELDS = "metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions";
const QUERY = `SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, campaign.start_date, campaign.end_date,
  campaign_budget.amount_micros, ${FIELDS} FROM campaign WHERE campaign.status != 'REMOVED'`;
const dailyQuery = () => `SELECT campaign.id, segments.date, ${FIELDS} FROM campaign
  WHERE segments.date BETWEEN '${daysAgo(HISTORY_DAYS - 1)}' AND '${daysAgo(0)}' AND campaign.status != 'REMOVED'`;

const STATUS: Record<string, Status> = { ENABLED: "active", PAUSED: "paused", REMOVED: "ended" };

async function search(query: string, headers: Record<string, string>, cid: string) {
  const rows: any[] = [];
  let pageToken: string | undefined;
  do {
    const r = await fetch(`https://googleads.googleapis.com/${apiVersion()}/customers/${cid}/googleAds:search`, {
      method: "POST", headers, body: JSON.stringify({ query, pageToken }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`Google Ads API: ${j.error?.message || r.status}`);
    rows.push(...(j.results ?? []));
    pageToken = j.nextPageToken;
  } while (pageToken);
  return rows;
}

export async function fetchCampaigns(orgId: string): Promise<Campaign[]> {
  const cid = env("GOOGLE_ADS_CUSTOMER_ID").replace(/-/g, "");
  const headers: Record<string, string> = {
    Authorization: `Bearer ${await accessToken(orgId)}`,
    "developer-token": env("GOOGLE_ADS_DEVELOPER_TOKEN"),
    "Content-Type": "application/json",
  };
  if (env("GOOGLE_ADS_LOGIN_CUSTOMER_ID")) headers["login-customer-id"] = env("GOOGLE_ADS_LOGIN_CUSTOMER_ID").replace(/-/g, "");

  const [rows, dailyRows] = await Promise.all([search(QUERY, headers, cid), search(dailyQuery(), headers, cid)]);

  const daily = new Map<string, DailyMetric[]>();
  for (const row of dailyRows) {
    const list = daily.get(String(row.campaign.id)) ?? [];
    list.push({
      date: row.segments.date,
      spend: Number(row.metrics?.costMicros ?? 0) / 1e6,
      impressions: Number(row.metrics?.impressions ?? 0),
      clicks: Number(row.metrics?.clicks ?? 0),
      conversions: Number(row.metrics?.conversions ?? 0),
    });
    daily.set(String(row.campaign.id), list);
  }

  return rows.map((row) => {
    const end = row.campaign.endDate;
    return {
      id: `g_${row.campaign.id}`,
      name: row.campaign.name,
      platform: (row.campaign.advertisingChannelType === "VIDEO" ? "youtube" : "google") as "youtube" | "google",
      status: STATUS[row.campaign.status] ?? "draft",
      budget: Number(row.campaignBudget?.amountMicros ?? 0) / 1e6,
      budgetPeriod: "daily" as const,
      spend: Number(row.metrics?.costMicros ?? 0) / 1e6,
      impressions: Number(row.metrics?.impressions ?? 0),
      clicks: Number(row.metrics?.clicks ?? 0),
      conversions: Math.round(Number(row.metrics?.conversions ?? 0)),
      startDate: row.campaign.startDate,
      endDate: end && !end.startsWith("2037") ? end : null,
      daily: (daily.get(String(row.campaign.id)) ?? []).sort((a, b) => a.date.localeCompare(b.date)),
    };
  });
}
