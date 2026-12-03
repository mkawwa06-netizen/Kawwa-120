import { describe, expect, it } from "vitest";
import { hints, isSynced, summary } from "../lib/plain";
import { daysAgo } from "../lib/range";
import type { Campaign } from "../lib/types";

const c = (o: Partial<Campaign>): Campaign => ({
  id: "c1", name: "A", platform: "meta", status: "active", budget: 1000, spend: 100, impressions: 1000, clicks: 50, conversions: 5,
  startDate: "2026-01-01", endDate: null, daily: [{ date: daysAgo(1), spend: 100, impressions: 1000, clicks: 50, conversions: 5 }], ...o,
});

describe("plain", () => {
  it("erkennt synchronisierte Kampagnen", () => {
    expect(isSynced({ id: "g_1" })).toBe(true);
    expect(isSynced({ id: "m_9" })).toBe(true);
    expect(isSynced({ id: "t_2" })).toBe(true);
    expect(isSynced({ id: "c1" })).toBe(false);
  });
  it("fasst Zahlen in einem Satz zusammen", () => {
    const s = summary({ spend: 200, impressions: 5000, clicks: 100, conversions: 10 }, "30");
    expect(s).toContain("in den letzten 30 Tagen");
    expect(s).toContain("200");
    expect(s).toContain("10 Ergebnisse");
    expect(summary({ spend: 0, impressions: 0, clicks: 0, conversions: 0 }, "7")).toMatch(/noch keine Zahlen/);
  });
  it("warnt bei fast aufgebrauchtem Budget und fehlenden Ergebnissen", () => {
    const h = hints([c({ spend: 950 }), c({ id: "c2", name: "B", conversions: 0, daily: [{ date: daysAgo(1), spend: 50, impressions: 10, clicks: 1, conversions: 0 }] })], "30");
    expect(h.some((x) => x.tone === "warn" && x.text.includes("95 %"))).toBe(true);
    expect(h.some((x) => x.tone === "warn" && x.text.includes("keine Ergebnisse"))).toBe(true);
  });
  it("nennt die günstigste Kampagne und pausierte", () => {
    const h = hints([c({ name: "Billig" }), c({ id: "c2", name: "Teuer", daily: [{ date: daysAgo(1), spend: 500, impressions: 1, clicks: 1, conversions: 5 }] }), c({ id: "c3", name: "Pause", status: "paused" })], "30");
    expect(h.find((x) => x.tone === "good")?.text).toContain("Billig");
    expect(h.find((x) => x.tone === "info")?.text).toContain("Pause");
  });
  it("gibt höchstens vier Hinweise", () => {
    const many = Array.from({ length: 8 }, (_, i) => c({ id: "p" + i, name: "P" + i, status: "paused" }));
    expect(hints(many, "30").length).toBeLessThanOrEqual(4);
  });
});
