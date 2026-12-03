import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const N = 16384;
export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  return `scrypt$${N}$${salt.toString("base64")}$${scryptSync(pw, salt, 64, { N }).toString("base64")}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, n, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = scryptSync(pw, Buffer.from(salt, "base64"), expected.length, { N: Number(n) });
  return timingSafeEqual(actual, expected);
}
// Gegen Zeitunterschiede bei unbekannten E-Mail-Adressen
export const DUMMY_HASH = hashPassword("dummy-password-for-timing");
