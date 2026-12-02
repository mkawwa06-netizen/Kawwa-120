// Läuft in Middleware (Edge) und Node: nur Web-Crypto verwenden.
export const COOKIE = "adhub_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 Tage
const enc = new TextEncoder();

const secret = () => process.env.ADHUB_SESSION_SECRET || process.env.ADHUB_PASSWORD || "";
export const authConfigured = () => !!process.env.ADHUB_PASSWORD;
export const sessionMaxAge = MAX_AGE;

async function hmac(msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}
const eq = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export async function createSession() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${await hmac(exp)}`;
}
export async function verifySession(v?: string) {
  if (!v || !authConfigured()) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return eq(sig, await hmac(exp));
}
export async function checkPassword(input: string) {
  const pw = process.env.ADHUB_PASSWORD ?? "";
  return !!pw && eq(await hmac("pw:" + input), await hmac("pw:" + pw));
}
