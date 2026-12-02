import type { Campaign, DailyMetric } from "./types";

export const HISTORY_DAYS = 90;
export const RANGES = [
  { key: "7", label: "7 Tage", days: 7 },
  { key: "30", label: "30 Tage", days: 30 },
  { key: "90", label: "90 Tage", days: 90 },
  { key: "all", label: "Gesamt", days: null },
] as const;
export type RangeKey = (typeof RANGES)[number]["key"];

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const daysAgo = (n: number) => isoDate(new Date(Date.now() - n * 864e5));
export const parseRange = (v?: string): RangeKey => (RANGES.some((r) => r.key === v) ? (v as RangeKey) : "30");

export interface Totals { spend: number; impressions: number; clicks: number; conversions: number }
const zero = (): Totals => ({ spend: 0, impressions: 0, clicks: 0, conversions: 0 });

/** Kennzahlen einer Kampagne im Zeitraum (bei "all": Gesamtwerte der Kampagne). */
export function metricsFor(c: Campaign, range: RangeKey): Totals {
  const days = RANGES.find((r) => r.key === range)!.days;
  if (days === null) return { spend: c.spend, impressions: c.impressions, clicks: c.clicks, conversions: c.conversions };
  const from = daysAgo(days - 1);
  return (c.daily ?? []).filter((d) => d.date >= from).reduce((a, d) => add(a, d), zero());
}
export function add(a: Totals, b: Totals): Totals {
  return { spend: a.spend + b.spend, impressions: a.impressions + b.impressions, clicks: a.clicks + b.clicks, conversions: a.conversions + b.conversions };
}
export const sumAll = (list: Totals[]) => list.reduce(add, zero());

/** Tagesreihe über alle Kampagnen, lückenlos für die letzten `days` Tage. */
export function dailySeries(list: Campaign[], days: number): DailyMetric[] {
  const map = new Map<string, DailyMetric>();
  for (let i = days - 1; i >= 0; i--) {
    const date = daysAgo(i);
    map.set(date, { date, ...zero() });
  }
  for (const c of list) for (const d of c.daily ?? []) {
    const t = map.get(d.date);
    if (t) Object.assign(t, add(t, d));
  }
  return [...map.values()];
}
