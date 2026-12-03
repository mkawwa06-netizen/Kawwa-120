// Läuft in der Middleware (Edge) und in Node: nur Web-Crypto verwenden.
export const COOKIE = "adhub_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 Tage
const enc = new TextEncoder();

/** Geheimnis zum Signieren der Sitzungen. In Produktion Pflicht. */
export function sessionSecret(): string {
  const s = process.env.ADHUB_SESSION_SECRET?.trim();
  if (s) return s;
  return process.env.NODE_ENV === "production" ? "" : "adhub-dev-secret-nur-lokal";
}
export const authConfigured = () => sessionSecret().length >= 16;

async function hmac(msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(sessionSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}
const eq = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export interface TokenData { userId: string; orgId: string }

export async function createSessionToken(t: TokenData): Promise<string> {
  const body = `${t.userId}.${t.orgId}.${Date.now() + SESSION_MAX_AGE * 1000}`;
  return `${body}.${await hmac(body)}`;
}
/** Prüft Signatur und Ablauf. Ob der Nutzer noch existiert, prüft der Server mit der Datenbank. */
export async function verifySessionToken(v?: string): Promise<TokenData | null> {
  if (!v || !authConfigured()) return null;
  const parts = v.split(".");
  if (parts.length !== 4) return null;
  const [userId, orgId, exp, sig] = parts;
  if (!userId || !orgId || Number(exp) < Date.now()) return null;
  return eq(sig, await hmac(`${userId}.${orgId}.${exp}`)) ? { userId, orgId } : null;
}
