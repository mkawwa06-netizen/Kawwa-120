import Link from "next/link";
import { listCampaigns } from "@/lib/store";
import { requireSession } from "@/lib/session";
import { trialActive } from "@/lib/accounts";
import { PLATFORMS, Platform } from "@/lib/types";
import { cpc, ctr, eur, num, pct } from "@/lib/format";
import { RANGES, dailySeries, metricsFor, parseRange, sumAll, daysAgo, Totals } from "@/lib/range";
import { TERMS, hints, rangeText, summary } from "@/lib/plain";
import RangeTabs from "@/components/RangeTabs";
import * as google from "@/lib/google";
import * as meta from "@/lib/meta";
import * as tiktok from "@/lib/tiktok";

export const dynamic = "force-dynamic";

const de = (d: string) => new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });

export default async function Dashboard({ searchParams }: { searchParams: { range?: string; willkommen?: string } }) {
  const range = parseRange(searchParams.range);
  const days = RANGES.find((r) => r.key === range)!.days;
  const s = await requireSession();
  const all = await listCampaigns(s.org.id);
  const connected = (await Promise.all([google.getTokens(s.org.id), meta.getTokens(s.org.id), tiktok.getTokens(s.org.id)])).some(Boolean);

  const tot = sumAll(all.map((c) => metricsFor(c, range)));
  let prev: Totals | null = null;
  if (days) {
    const from = daysAgo(2 * days - 1), to = daysAgo(days);
    prev = sumAll(all.flatMap((c) => (c.daily ?? []).filter((d) => d.date >= from && d.date <= to)));
  }
  // Ausgaben: Anstieg ist nicht "gut" oder "schlecht" → neutral; bei Klicks/Aufrufen/Ergebnissen bedeutet mehr besser.
  const delta = (cur: number, old: number | undefined, neutral = false) => {
    if (!old) return null;
    const p = ((cur - old) / old) * 100;
    const cls = neutral ? "flat" : p >= 0 ? "up" : "down";
    return <span className={`delta ${cls}`} title="Veränderung zum Zeitraum davor">{p >= 0 ? "▲" : "▼"} {Math.abs(p).toFixed(0)} % zum Zeitraum davor</span>;
  };

  const byPlatform = (Object.keys(PLATFORMS) as Platform[]).map((p) => ({
    p, spend: all.filter((c) => c.platform === p).reduce((a, c) => a + metricsFor(c, range).spend, 0),
  }));
  const max = Math.max(1, ...byPlatform.map((x) => x.spend));
  const series = days ? dailySeries(all, days) : null;
  const smax = series ? Math.max(1, ...series.map((d) => d.spend)) : 1;
  const tips = hints(all, range);

  const main = [
    { t: TERMS.spend, v: eur(tot.spend), d: delta(tot.spend, prev?.spend, true) },
    { t: TERMS.views, v: num(tot.impressions), d: delta(tot.impressions, prev?.impressions) },
    { t: TERMS.clicks, v: num(tot.clicks), d: delta(tot.clicks, prev?.clicks) },
    { t: TERMS.results, v: num(tot.conversions), d: delta(tot.conversions, prev?.conversions) },
  ];
  const more = [
    { t: TERMS.ctr, v: pct(ctr(tot.clicks, tot.impressions)) },
    { t: TERMS.cpc, v: `${cpc(tot.spend, tot.clicks).toFixed(2).replace(".", ",")} €` },
    { t: TERMS.cpr, v: tot.conversions ? `${(tot.spend / tot.conversions).toFixed(2).replace(".", ",")} €` : "–" },
  ];

  return (
    <>
      <h1>Übersicht</h1>
      {searchParams.willkommen && (
        <div className="notice info" role="status">
          <b>Willkommen bei AdHub, {s.user.name}!</b>{" "}
          {trialActive(s.org) ? `Du testest Business bis ${new Date(s.org.trialUntil!).toLocaleDateString("de-DE")}. ` : ""}
          Die Zahlen unten sind Beispiele. Verbinde dein Werbekonto, um deine echten Zahlen zu sehen, und lade dein Team unter „Team“ ein.
        </div>
      )}
      {!connected && (
        <div className="notice info">
          <b>Du siehst gerade Beispieldaten.</b> Verbinde dein Werbekonto, um deine echten Zahlen zu sehen.{" "}
          <Link href="/platforms">Konto verbinden →</Link>
        </div>
      )}
      <p className="lead">{summary(tot, range)}</p>
      <div className="row" style={{ marginBottom: 16 }}>
        <span className="muted">Zeitraum:</span>
        <RangeTabs current={range} />
      </div>

      <div className="grid4">
        {main.map(({ t, v, d }) => (
          <div className="card kpi" key={t.label}>
            <div className="l">{t.label}</div>
            <div className="v">{v}</div>
            {d && <div>{d}</div>}
            <div className="h">{t.help}</div>
          </div>
        ))}
      </div>

      {tips.length > 0 && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2>Das fällt auf</h2>
          <ul className="tips">
            {tips.map((h) => <li key={h.text} className={h.tone}>{h.text}</li>)}
          </ul>
        </section>
      )}

      {series && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2>Ausgaben pro Tag</h2>
          <div className="spark" role="img" aria-label={`Ausgaben pro Tag ${rangeText(range)}`}>
            {series.map((d) => <i key={d.date} title={`${de(d.date)}: ${eur(d.spend)}`} style={{ height: `${(d.spend / smax) * 100}%` }} />)}
          </div>
          <div className="axis"><span>{de(series[0].date)}</span><span>{de(series[series.length - 1].date)}</span></div>
        </section>
      )}

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Wo dein Geld hingeht</h2>
        <div className="chart">
          {byPlatform.map((x) => (
            <div className="col" key={x.p}>
              <span>{eur(x.spend)}</span>
              <i style={{ height: `${(x.spend / max) * 100}%`, minHeight: 2, background: PLATFORMS[x.p].color }} />
              <span>{PLATFORMS[x.p].label.replace(" Ads", "")}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Weitere Kennzahlen</h2>
        <div className="more">
          {more.map(({ t, v }) => (
            <div key={t.label}><div className="l">{t.label}</div><div className="mv">{v}</div><div className="h">{t.help}</div></div>
          ))}
        </div>
      </section>
    </>
  );
}
