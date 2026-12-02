import { listCampaigns } from "@/lib/store";
import { PLATFORMS, Platform } from "@/lib/types";
import { cpc, ctr, eur, num, pct } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const all = await listCampaigns();
  const sum = (k: "spend" | "impressions" | "clicks" | "conversions") => all.reduce((a, c) => a + c[k], 0);
  const spend = sum("spend"), imps = sum("impressions"), clicks = sum("clicks"), conv = sum("conversions");
  const active = all.filter((c) => c.status === "active").length;

  const byPlatform = (Object.keys(PLATFORMS) as Platform[]).map((p) => {
    const l = all.filter((c) => c.platform === p);
    return { p, spend: l.reduce((a, c) => a + c.spend, 0), n: l.length };
  });
  const max = Math.max(1, ...byPlatform.map((x) => x.spend));

  const kpis = [
    ["Ausgaben gesamt", eur(spend)],
    ["Impressionen", num(imps)],
    ["Klicks", num(clicks)],
    ["CTR", pct(ctr(clicks, imps))],
    ["Ø CPC", `${cpc(spend, clicks).toFixed(2).replace(".", ",")} €`],
    ["Conversions", num(conv)],
    ["Aktive Kampagnen", String(active)],
  ];

  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid">
        {kpis.map(([l, v]) => (
          <div className="card kpi" key={l}><div className="l">{l}</div><div className="v">{v}</div></div>
        ))}
      </div>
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
