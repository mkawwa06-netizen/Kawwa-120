import type { Campaign } from "./types";
import { RANGES, RangeKey, metricsFor, Totals } from "./range";
import { eur, num } from "./format";

/** Verständliche Begriffe statt Fachwörtern – an einer Stelle, damit überall dasselbe steht. */
export const TERMS = {
  spend: { label: "Ausgaben", help: "So viel Geld haben deine Anzeigen gekostet." },
  views: { label: "Aufrufe", help: "Wie oft deine Anzeige gezeigt wurde." },
  clicks: { label: "Klicks", help: "Wie oft jemand auf deine Anzeige getippt oder geklickt hat." },
  results: { label: "Ergebnisse", help: "Käufe, Anfragen oder andere Ziele, die durch Anzeigen entstanden sind." },
  ctr: { label: "Klickrate", help: "Wie viele von 100 Aufrufen zu einem Klick führen." },
  cpc: { label: "Kosten pro Klick", help: "Was ein einzelner Klick im Schnitt kostet." },
  cpr: { label: "Kosten pro Ergebnis", help: "Was ein Ergebnis im Schnitt kostet. Je niedriger, desto besser." },
} as const;

export const STATUS_PLAIN = { active: "Läuft", paused: "Pausiert", draft: "Entwurf", ended: "Beendet" } as const;

/** Aus Plattform synchronisiert (nur ansehen) oder in AdHub selbst angelegt. */
export const isSynced = (c: Pick<Campaign, "id">) => /^[gmt]_/.test(c.id);

export const rangeText = (k: RangeKey) =>
  ({ "7": "in den letzten 7 Tagen", "30": "in den letzten 30 Tagen", "90": "in den letzten 90 Tagen", all: "insgesamt" })[k];

export function summary(t: Totals, range: RangeKey) {
  if (!t.spend && !t.impressions) return `Für diesen Zeitraum gibt es noch keine Zahlen.`;
  const cpr = t.conversions ? ` Ein Ergebnis hat im Schnitt ${eur(t.spend / t.conversions)} gekostet.` : "";
  return `Du hast ${rangeText(range)} ${eur(t.spend)} ausgegeben. Deine Anzeigen wurden ${num(t.impressions)}-mal gezeigt und ${num(t.clicks)}-mal angeklickt. Daraus sind ${num(t.conversions)} Ergebnisse entstanden.${cpr}`;
}

export interface Hint { tone: "good" | "warn" | "info"; text: string }

/** Kurze, konkrete Hinweise: was läuft gut, wo lohnt sich ein Blick. */
export function hints(all: Campaign[], range: RangeKey): Hint[] {
  const out: Hint[] = [];
  const active = all.filter((c) => c.status === "active");
  for (const c of active) {
    if (c.budgetPeriod !== "daily" && c.budget > 0 && c.spend / c.budget >= 0.9)
      out.push({ tone: "warn", text: `„${c.name}“ hat ${Math.round((c.spend / c.budget) * 100)} % des Budgets verbraucht.` });
  }
  const m = (c: Campaign) => metricsFor(c, range);
  for (const c of active) {
    const x = m(c);
    if (x.spend > 0 && x.conversions === 0) out.push({ tone: "warn", text: `„${c.name}“ hat Geld gekostet, aber noch keine Ergebnisse gebracht.` });
  }
  const withResults = active.map((c) => ({ c, x: m(c) })).filter(({ x }) => x.conversions > 0 && x.spend > 0);
  if (withResults.length >= 2) {
    const best = withResults.reduce((a, b) => (a.x.spend / a.x.conversions <= b.x.spend / b.x.conversions ? a : b));
    out.push({ tone: "good", text: `Am günstigsten läuft „${best.c.name}“: ${eur(best.x.spend / best.x.conversions)} pro Ergebnis.` });
  }
  for (const c of all.filter((c) => c.status === "paused"))
    out.push({ tone: "info", text: `„${c.name}“ ist pausiert und zeigt aktuell keine Anzeigen.` });
  return out.slice(0, 4);
}

export const rangeLabel = (k: RangeKey) => RANGES.find((r) => r.key === k)!.label;
