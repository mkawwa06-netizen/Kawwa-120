"use client";
import { useState } from "react";
import { Campaign, PLATFORMS, Platform, STATUS_LABEL, Status } from "@/lib/types";
import { ctr, eur, num, pct } from "@/lib/format";
import { RANGES, RangeKey, metricsFor } from "@/lib/range";

export default function CampaignManager({ initial }: { initial: Campaign[] }) {
  const [list, setList] = useState(initial);
  const [pf, setPf] = useState<"all" | Platform>("all");
  const [st, setSt] = useState<"all" | Status>("all");
  const [q, setQ] = useState("");
  const [range, setRange] = useState<RangeKey>("all");
  const [form, setForm] = useState({ name: "", platform: "google" as Platform, budget: "1000" });
  const [err, setErr] = useState("");

  const shown = list.filter(
    (c) => (pf === "all" || c.platform === pf) && (st === "all" || c.status === st) && c.name.toLowerCase().includes(q.toLowerCase())
  );

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const r = await fetch("/api/campaigns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (!r.ok) return setErr("Bitte Name und Budget prüfen.");
    setList([await r.json(), ...list]);
    setForm({ ...form, name: "" });
  }
  async function setStatus(id: string, status: Status) {
    const r = await fetch(`/api/campaigns/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (r.ok) { const u = await r.json(); setList(list.map((c) => (c.id === id ? u : c))); }
  }
  async function remove(id: string) {
    if (!confirm("Kampagne wirklich löschen?")) return;
    const r = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    if (r.ok) setList(list.filter((c) => c.id !== id));
  }

  return (
    <>
      <form className="card row" onSubmit={add}>
        <input placeholder="Neue Kampagne …" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as Platform })}>
          {Object.entries(PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <input type="number" min="0" style={{ width: 120 }} value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} aria-label="Budget in Euro" />
        <button className="primary">Anlegen</button>
        {err && <span style={{ color: "#dc2626" }}>{err}</span>}
      </form>
      <div className="row">
        <input placeholder="Suchen …" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={pf} onChange={(e) => setPf(e.target.value as any)}>
          <option value="all">Alle Plattformen</option>
          {Object.entries(PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={range} onChange={(e) => setRange(e.target.value as RangeKey)} aria-label="Zeitraum">
          {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select>
        <select value={st} onChange={(e) => setSt(e.target.value as any)}>
          <option value="all">Alle Status</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="card tw">
        <table>
          <thead><tr><th>Kampagne</th><th>Plattform</th><th>Status</th><th>Budget</th><th>Ausgaben</th><th>Impr.</th><th>CTR</th><th>Conv.</th><th></th></tr></thead>
          <tbody>
            {shown.map((c) => {
              const m = metricsFor(c, range);
              return (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td><span className="dot" style={{ background: PLATFORMS[c.platform].color }} />{PLATFORMS[c.platform].label}</td>
                <td><span className={`badge ${c.status}`}>{STATUS_LABEL[c.status]}</span></td>
                <td>{eur(c.budget)}{c.budgetPeriod === "daily" ? " / Tag" : ""}</td>
                <td>{range !== "all" || c.budgetPeriod === "daily" ? <span>{eur(m.spend)}</span> : <div className="bar"><i style={{ width: `${c.budget ? Math.min(100, (c.spend / c.budget) * 100) : 0}%` }} /></div>}</td>
                <td>{num(m.impressions)}</td>
                <td>{pct(ctr(m.clicks, m.impressions))}</td>
                <td>{num(m.conversions)}</td>
                <td>
                  {c.status === "active" && <button className="sm" onClick={() => setStatus(c.id, "paused")}>Pausieren</button>}
                  {(c.status === "paused" || c.status === "draft") && <button className="sm" onClick={() => setStatus(c.id, "active")}>{c.status === "draft" ? "Starten" : "Fortsetzen"}</button>}{" "}
                  <button className="sm danger" onClick={() => remove(c.id)}>Löschen</button>
                </td>
              </tr>
            );})}
            {!shown.length && <tr><td colSpan={9} style={{ color: "var(--muted)" }}>Keine Kampagnen gefunden.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
