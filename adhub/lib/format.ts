export const eur = (n: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
export const num = (n: number) => new Intl.NumberFormat("de-DE").format(Math.round(n));
export const pct = (n: number) => `${n.toLocaleString("de-DE", { maximumFractionDigits: 2 })} %`;
export const ctr = (clicks: number, imps: number) => (imps ? (clicks / imps) * 100 : 0);
export const cpc = (spend: number, clicks: number) => (clicks ? spend / clicks : 0);
