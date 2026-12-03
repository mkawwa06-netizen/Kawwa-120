"use client";
import { useState } from "react";
import { Campaign, PLATFORMS, Platform, Status } from "@/lib/types";
import { eur, num } from "@/lib/format";
import { RANGES, RangeKey, metricsFor } from "@/lib/range";
import { STATUS_PLAIN, TERMS, isSynced } from "@/lib/plain";

export default function CampaignManager({ initial, canEdit }: { initial: Campaign[]; canEdit: boolean }) {
  const [list, setList] = useState(initial);
  const [pf, setPf] = useState<"all" | Platform>("all");
  const [st, setSt] = useState<"all" | Status>("all");
  const [q, setQ] = useState("");
  const [range, setRange] = useState<RangeKey>("30");
  const [form, setForm] = useState({ name: "", platform: "google" as Platform, budget: "1000" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const shown = list.filter(
    (c) => (pf === "all" || c.platform === pf) && (st === "all" || c.status === st) && c.name.toLowerCase().includes(q.toLowerCase())
  );
  const hasSynced = list.some(isSynced);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const r = await fetch("/api/campaigns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (!r.ok) return setMsg({ ok: false, text: "Das hat nicht geklappt. Bitte prüfe den Namen und das Budget." });
    setList([await r.json(), ...list]);
    setForm({ ...form, name: "" });
    setMsg({ ok: true, text: "Gespeichert. Die Kampagne steht jetzt als Entwurf in der Liste." });
  }
  async function setStatus(id: string, status: Status) {
    const r = await fetch(`/api/campaigns/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (r.ok) { const u = await r.json(); setList(list.map((c) => (c.id === id ? u : c))); }
  }
  async function remove(id: string) {
    const r = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    if (r.ok) { setList(list.filter((c) => c.id !== id)); setConfirmId(null); }
  }

  return (
    <>
      {canEdit ? <form className="card" onSubmit={add} style={{ marginBottom: 16 }}>
        <h2>Kampagne vormerken</h2>
        <p className="small" style={{ marginTop: 0 }}>
          Hier hältst du fest, was du planst. Die Anzeige selbst erstellst du weiterhin bei Google, Meta oder TikTok. Sobald sie dort läuft, erscheint sie hier automatisch.
        </p>
        <div className="formgrid">
          <label className="field">Name der Kampagne
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="z. B. Winter-Aktion" required />
          </label>
          <label className="field">Wo soll sie laufen?
            <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as Platform })}>
              {Object.entries(PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="field">Budget in Euro
            <input type="number" min="0" style={{ width: 130 }} value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
          </label>
          <button className="primary">Speichern</button>
        </div>
        {msg && <p role="status" style={{ color: msg.ok ? "var(--ok)" : "#dc2626", marginBottom: 0 }}>{msg.text}</p>}
      </form> : <div className="notice">Du hast Leserechte und kannst Kampagnen ansehen, aber nichts ändern.</div>}

      <div className="row">
        <label className="field">Suchen<input placeholder="Name eingeben" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="field">Plattform
          <select value={pf} onChange={(e) => setPf(e.target.value as "all" | Platform)}>
            <option value="all">Alle</option>
            {Object.entries(PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label className="field">Status
          <select value={st} onChange={(e) => setSt(e.target.value as "all" | Status)}>
            <option value="all">Alle</option>
            {Object.entries(STATUS_PLAIN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="field">Zahlen für
          <select value={range} onChange={(e) => setRange(e.target.value as RangeKey)}>
            {RANGES.map((r) => <option key={r.key} value={r.key}>{r.key === "all" ? "Gesamte Laufzeit" : `Letzte ${r.label}`}</option>)}
          </select>
        </label>
      </div>

      <div className="card tw">
        <table className="rt">
          <thead>
            <tr><th>Kampagne</th><th>Plattform</th><th>Status</th><th title={TERMS.spend.help}>{TERMS.spend.label}</th><th title={TERMS.clicks.help}>{TERMS.clicks.label}</th><th title={TERMS.results.help}>{TERMS.results.label}</th><th></th></tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const m = metricsFor(c, range);
              const synced = isSynced(c);
              return (
                <tr key={c.id}>
                  <td className="first">{c.name}<span className="tag">{synced ? `Aus deinem ${PLATFORMS[c.platform].label}-Konto` : "Von dir vorgemerkt"}</span></td>
                  <td data-l="Plattform"><span><span className="dot" style={{ background: PLATFORMS[c.platform].color }} />{PLATFORMS[c.platform].label}</span></td>
                  <td data-l="Status"><span className={`badge ${c.status}`}>{STATUS_PLAIN[c.status]}</span></td>
                  <td data-l={TERMS.spend.label}>{eur(m.spend)}</td>
                  <td data-l={TERMS.clicks.label}>{num(m.clicks)}</td>
                  <td data-l={TERMS.results.label}>{num(m.conversions)}</td>
                  <td className="act">
                    {!canEdit ? null : synced ? (
                      <span className="small">Nur ansehen – ändern kannst du das bei {PLATFORMS[c.platform].label.replace(" Ads", "")}</span>
                    ) : confirmId === c.id ? (
                      <>
                        <span>Wirklich entfernen?</span>
                        <button className="sm danger" onClick={() => remove(c.id)}>Ja, entfernen</button>
                        <button className="sm" onClick={() => setConfirmId(null)}>Abbrechen</button>
                      </>
                    ) : (
                      <>
                        {c.status === "active" && <button className="sm" onClick={() => setStatus(c.id, "paused")}>Als pausiert markieren</button>}
                        {(c.status === "paused" || c.status === "draft") && <button className="sm" onClick={() => setStatus(c.id, "active")}>Als laufend markieren</button>}
                        <button className="sm danger" onClick={() => setConfirmId(c.id)}>Entfernen</button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {!shown.length && (
              <tr><td colSpan={7} className="muted">{list.length ? "Keine Kampagne passt zu deiner Auswahl. Ändere die Filter oben." : "Noch keine Kampagnen. Verbinde dein Konto oder merke oben eine Kampagne vor."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {hasSynced && <p className="small">Kampagnen aus deinem Konto zeigt AdHub nur an. Pausieren oder ändern kannst du sie direkt bei der Plattform.</p>}
    </>
  );
}
