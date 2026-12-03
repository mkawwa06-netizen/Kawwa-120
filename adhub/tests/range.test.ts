import { describe, expect, it } from "vitest";
import { dailySeries, daysAgo, metricsFor, parseRange } from "../lib/range";
import type { Campaign } from "../lib/types";

const camp = (daily: Campaign["daily"]): Campaign => ({
  id: "x", name: "x", platform: "google", status: "active", budget: 0, spend: 1000, impressions: 1000, clicks: 100, conversions: 10,
  startDate: "2026-01-01", endDate: null, daily,
});
const day = (ago: number, spend: number) => ({ date: daysAgo(ago), spend, impressions: spend * 10, clicks: spend, conversions: 1 });

describe("range", () => {
  it("parseRange fällt auf 30 zurück", () => {
    expect(parseRange(undefined)).toBe("30");
    expect(parseRange("foo")).toBe("30");
    expect(parseRange("all")).toBe("all");
  });
  it("metricsFor summiert nur Tage im Zeitraum", () => {
    const c = camp([day(0, 10), day(6, 20), day(7, 40), day(40, 80)]);
    expect(metricsFor(c, "7").spend).toBe(30);
    expect(metricsFor(c, "30").spend).toBe(70);
    expect(metricsFor(c, "90").spend).toBe(150);
  });
  it("'all' nutzt die Gesamtwerte, auch ohne Tageswerte", () => {
    expect(metricsFor(camp(undefined), "all").spend).toBe(1000);
    expect(metricsFor(camp(undefined), "7").spend).toBe(0);
  });
  it("dailySeries liefert lückenlos `days` Einträge", () => {
    const s = dailySeries([camp([day(2, 5)])], 7);
    expect(s).toHaveLength(7);
    expect(s[s.length - 3].spend).toBe(5);
    expect(s[0].spend).toBe(0);
  });
});
