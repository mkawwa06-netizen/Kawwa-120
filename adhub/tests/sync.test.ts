import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { daysAgo } from "../lib/range";

// Diese Tests prüfen die Verarbeitung der API-Antworten gegen nachgebaute Antworten
// (so, wie die Anbindungen sie laut Doku erwarten) – nicht gegen die echten Dienste.

const json = (body: unknown, ok = true) => Promise.resolve({ ok, status: ok ? 200 : 400, json: () => Promise.resolve(body) } as Response);
const D1 = daysAgo(1), D2 = daysAgo(2);

let org = "";
let conn: typeof import("../lib/connections");
beforeAll(async () => {
  process.chdir(mkdtempSync(path.join(tmpdir(), "adhub-sync-")));
  const accounts = await import("../lib/accounts");
  conn = await import("../lib/connections");
  org = accounts.registerAccount({ email: "s@x.de", name: "S", password: "passwort123", orgName: "S" }).orgId;
  for (const f of ["google", "meta", "tiktok"]) conn.saveConnection(org, f, { refresh_token: "r", access_token: "a", expiresAt: null, connectedAt: "x" });
  Object.assign(process.env, {
    GOOGLE_CLIENT_ID: "i", GOOGLE_CLIENT_SECRET: "s", GOOGLE_ADS_DEVELOPER_TOKEN: "d", GOOGLE_ADS_CUSTOMER_ID: "123-456-7890",
    META_APP_ID: "i", META_APP_SECRET: "s", META_AD_ACCOUNT_ID: "act_99",
    TIKTOK_APP_ID: "i", TIKTOK_APP_SECRET: "s", TIKTOK_ADVERTISER_ID: "55",
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("Google", () => {
  it("mappt Kampagnen, Budget, Status, YouTube und Tageswerte", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
      calls.push(String(url));
      if (String(url).includes("oauth2.googleapis.com")) return json({ access_token: "tok" });
      const q = JSON.parse(String(init?.body)).query as string;
      expect(String(url)).toContain("/customers/1234567890/"); // Bindestriche entfernt
      if (q.includes("segments.date"))
        return json({ results: [{ campaign: { id: "1" }, segments: { date: D1 }, metrics: { costMicros: "2500000", impressions: "100", clicks: "5", conversions: 1.5 } }] });
      return json({ results: [
        { campaign: { id: "1", name: "Suche", status: "ENABLED", advertisingChannelType: "SEARCH", startDate: "2026-01-01", endDate: "2037-12-30" }, campaignBudget: { amountMicros: "20000000" }, metrics: { costMicros: "9000000", impressions: "500", clicks: "20", conversions: 3.4 } },
        { campaign: { id: "2", name: "Video", status: "PAUSED", advertisingChannelType: "VIDEO", startDate: "2026-02-01", endDate: "2026-12-31" }, campaignBudget: { amountMicros: "5000000" }, metrics: {} },
      ] });
    });
    const { fetchCampaigns } = await import("../lib/google");
    const [a, b] = await fetchCampaigns(org);
    expect(a).toMatchObject({ id: "g_1", platform: "google", status: "active", budget: 20, budgetPeriod: "daily", spend: 9, conversions: 3, endDate: null });
    expect(a.daily).toEqual([{ date: D1, spend: 2.5, impressions: 100, clicks: 5, conversions: 1.5 }]);
    expect(b).toMatchObject({ platform: "youtube", status: "paused", spend: 0, endDate: "2026-12-31", daily: [] });
  });
  it("gibt API-Fehler verständlich weiter", async () => {
    vi.stubGlobal("fetch", (url: string) => String(url).includes("oauth2") ? json({ access_token: "t" }) : json({ error: { message: "DEVELOPER_TOKEN_NOT_APPROVED" } }, false));
    const { fetchCampaigns } = await import("../lib/google");
    await expect(fetchCampaigns(org)).rejects.toThrow(/DEVELOPER_TOKEN_NOT_APPROVED/);
  });
});

describe("Meta", () => {
  it("rechnet Cent um, zählt Käufe+Leads, holt Tageswerte, folgt Paging", async () => {
    vi.stubGlobal("fetch", (url: string) => {
      const u = String(url);
      if (u.includes("/insights")) return json({ data: [{ campaign_id: "10", date_start: D2, spend: "12.5", impressions: "1000", clicks: "40", actions: [{ action_type: "purchase", value: "2" }, { action_type: "lead", value: "1" }, { action_type: "link_click", value: "40" }] }] });
      if (u.includes("PAGE2")) return json({ data: [{ id: "11", name: "Zwei", status: "ARCHIVED", lifetime_budget: "50000" }] });
      return json({ data: [{ id: "10", name: "Eins", status: "ACTIVE", daily_budget: "2500", start_time: "2026-03-01T00:00:00+0100", insights: { data: [{ spend: "100.5", impressions: "9000", clicks: "300", actions: [{ action_type: "offsite_conversion.fb_pixel_purchase", value: "7" }] }] } }], paging: { next: "https://graph.facebook.com/PAGE2" } });
    });
    const { fetchCampaigns } = await import("../lib/meta");
    const [a, b] = await fetchCampaigns(org);
    expect(a).toMatchObject({ id: "m_10", platform: "meta", status: "active", budget: 25, budgetPeriod: "daily", spend: 100.5, clicks: 300, conversions: 7, startDate: "2026-03-01" });
    expect(a.daily).toEqual([{ date: D2, spend: 12.5, impressions: 1000, clicks: 40, conversions: 3 }]);
    expect(b).toMatchObject({ id: "m_11", status: "ended", budget: 500, budgetPeriod: "total", spend: 0 });
  });
  it("meldet abgelaufenes Token", async () => {
    conn.saveConnection(org, "meta", { access_token: "a", expiresAt: "2020-01-01T00:00:00Z", connectedAt: "x" });
    const { fetchCampaigns } = await import("../lib/meta");
    await expect(fetchCampaigns(org)).rejects.toThrow(/abgelaufen/);
  });
});

describe("TikTok", () => {
  it("holt Kampagnen, Lifetime-Summen und Tageswerte in 30-Tage-Blöcken", async () => {
    const ranges: string[] = [];
    vi.stubGlobal("fetch", (url: URL) => {
      const u = new URL(String(url));
      if (u.pathname.endsWith("/campaign/get/"))
        return json({ code: 0, data: { list: [
          { campaign_id: "7", campaign_name: "Gen Z", operation_status: "ENABLE", budget: 30, budget_mode: "BUDGET_MODE_DAY", create_time: "2026-05-04 10:00:00" },
          { campaign_id: "8", campaign_name: "weg", operation_status: "DELETE", budget: 0, budget_mode: "BUDGET_MODE_TOTAL", create_time: "2026-05-04 10:00:00" },
        ], page_info: { total_page: 1 } } });
      if (u.searchParams.get("query_lifetime"))
        return json({ code: 0, data: { list: [{ dimensions: { campaign_id: "7" }, metrics: { spend: "80.20", impressions: "5000", clicks: "90", conversion: "4" } }], page_info: { total_page: 1 } } });
      ranges.push(`${u.searchParams.get("start_date")}..${u.searchParams.get("end_date")}`);
      return json({ code: 0, data: { list: ranges.length === 1 ? [{ dimensions: { campaign_id: "7", stat_time_day: `${D1} 00:00:00` }, metrics: { spend: "3", impressions: "200", clicks: "4", conversion: "1" } }] : [], page_info: { total_page: 1 } } });
    });
    const { fetchCampaigns } = await import("../lib/tiktok");
    const list = await fetchCampaigns(org);
    expect(list).toHaveLength(1); // gelöschte Kampagne ausgefiltert
    expect(list[0]).toMatchObject({ id: "t_7", status: "active", budgetPeriod: "daily", spend: 80.2, conversions: 4, startDate: "2026-05-04" });
    expect(list[0].daily).toEqual([{ date: D1, spend: 3, impressions: 200, clicks: 4, conversions: 1 }]);
    expect(ranges).toEqual([`${daysAgo(29)}..${daysAgo(0)}`, `${daysAgo(59)}..${daysAgo(30)}`, `${daysAgo(89)}..${daysAgo(60)}`]);
  });
  it("wirft bei API-Fehlercode", async () => {
    vi.stubGlobal("fetch", () => json({ code: 40105, message: "Access token is invalid" }));
    const { fetchCampaigns } = await import("../lib/tiktok");
    await expect(fetchCampaigns(org)).rejects.toThrow(/Access token is invalid/);
  });
});
