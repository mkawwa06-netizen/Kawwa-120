import { listCampaigns } from "@/lib/store";
import { PLATFORMS, Platform } from "@/lib/types";
import { cpc, ctr, eur, num, pct } from "@/lib/format";
import { RANGES, dailySeries, metricsFor, parseRange, sumAll, daysAgo, Totals } from "@/lib/range";
import RangeTabs from "@/components/RangeTabs";

export const dynamic = "force-dynamic";

const de = (d: string) => new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });

export default async function Dashboard({ searchParams }: { searchParams: { range?: string } }) {
  const range = parseRange(searchParams.range);
  const days = RANGES.find((r) => r.key === range)!.days;
  const all = await listCampaigns();

  const tot = sumAll(all.map((c) => metricsFor(c, range)));
  const active = all.filter((c) => c.status === "active").length;

  // Vorperiode (nur bei festen Zeiträumen): gleich lange Spanne direkt davor
  let prev: Totals | null = null;
  if (days) {
    const from = daysAgo(2 * days - 1), to = daysAgo(days);
    prev = sumAll(all.flatMap((c) => (c.daily ?? []).filter((d) => d.date >= from && d.date <= to)));
  }
  const delta = (cur: number, old?: number) => {
    if (old === undefined || !old) return null;
    const p = ((cur - old) / old) * 100;
    return <span className={`delta ${p >= 0 ? "up" : "down"}`}>{p >= 0 ? "▲" : "▼"} {Math.abs(p).toFixed(0)} %</span>;
  };

  const byPlatform = (Object.keys(PLATFORMS) as Platform[]).map((p) => ({
    p, spend: all.filter((c) => c.platform === p).reduce((a, c) => a + metricsFor(c, range).spend, 0),
  }));
  const max = Math.max(1, ...byPlatform.map((x) => x.spend));
  const series = days ? dailySeries(all, days) : null;
  const smax = series ? Math.max(1, ...series.map((d) => d.spend)) : 1;

  const kpis: [string, string, React.ReactNode][] = [
    ["Ausgaben", eur(tot.spend), delta(tot.spend, prev?.spend)],
    ["Impressionen", num(tot.impressions), delta(tot.impressions, prev?.impressions)],
    ["Klicks", num(tot.clicks), delta(tot.clicks, prev?.clicks)],
    ["CTR", pct(ctr(tot.clicks, tot.impressions)), null],
    ["Ø CPC", `${cpc(tot.spend, tot.clicks).toFixed(2).replace(".", ",")} €`, null],
    ["Conversions", num(tot.conversions), delta(tot.conversions, prev?.conversions)],
    ["Aktive Kampagnen", String(active), null],
  ];

  return (
    <>
      <h1>Dashboard</h1>
      <RangeTabs current={range} />
      <div className="grid">
        {kpis.map(([l, v, d]) => (
          <div className="card kpi" key={l}><div className="l">{l}</div><div className="v">{v}{d}</div></div>
        ))}
      </div>
      {series && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginTop: 0 }}>Tägliche Ausgaben</h3>
          <div className="spark">
            {series.map((d) => (
              <i key={d.date} title={`${de(d.date)}: ${eur(d.spend)}`} style={{ height: `${(d.spend / smax) * 100}%` }} />
            ))}
          </div>
          <div className="axis"><span>{de(series[0].date)}</span><span>{de(series[series.length - 1].date)}</span></div>
        </div>
      )}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Ausgaben nach Plattform</h3>
        <div className="chart">
          {byPlatform.map((x) => (
            <div className="col" key={x.p}>
              <span>{eur(x.spend)}</span>
              <i style={{ height: `${(x.spend / max) * 100}%`, minHeight: 2, background: PLATFORMS[x.p].color }} />
              <span>{PLATFORMS[x.p].label.replace(" Ads", "")}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
