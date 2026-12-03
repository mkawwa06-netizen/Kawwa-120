import { beforeEach, describe, expect, it } from "vitest";
import { authConfigured, createSessionToken, verifySessionToken } from "../lib/auth";
import { hashPassword, verifyPassword } from "../lib/password";

beforeEach(() => { process.env.ADHUB_SESSION_SECRET = "ein-langes-geheimnis-fuer-tests"; });

describe("Sitzungen", () => {
  it("akzeptiert eigene Tokens", async () => {
    const t = await createSessionToken({ userId: "u1", orgId: "o1" });
    expect(await verifySessionToken(t)).toEqual({ userId: "u1", orgId: "o1" });
  });
  it("lehnt manipulierte, abgelaufene und fremde Tokens ab", async () => {
    const t = await createSessionToken({ userId: "u1", orgId: "o1" });
    const [u, o, e, sig] = t.split(".");
    expect(await verifySessionToken(`u2.${o}.${e}.${sig}`)).toBeNull(); // andere Person
    expect(await verifySessionToken(`${u}.o2.${e}.${sig}`)).toBeNull(); // andere Firma
    expect(await verifySessionToken(`${u}.${o}.1000.${sig}`)).toBeNull(); // abgelaufen
    expect(await verifySessionToken("a.b.9999999999999.abc")).toBeNull();
    expect(await verifySessionToken(undefined)).toBeNull();
    expect(await verifySessionToken("quatsch")).toBeNull();
  });
  it("Token mit anderem Geheimnis sind ungültig", async () => {
    const t = await createSessionToken({ userId: "u1", orgId: "o1" });
    process.env.ADHUB_SESSION_SECRET = "ein-anderes-langes-geheimnis-123";
    expect(await verifySessionToken(t)).toBeNull();
  });
  it("ohne ausreichendes Geheimnis ist in Produktion nichts gültig", async () => {
    const t = await createSessionToken({ userId: "u1", orgId: "o1" });
    process.env.ADHUB_SESSION_SECRET = "kurz";
    expect(authConfigured()).toBe(false);
    expect(await verifySessionToken(t)).toBeNull();
  });
});

describe("Passwörter", () => {
  it("prüft richtig und falsch, Hashes sind gesalzen", () => {
    const h = hashPassword("geheim123");
    expect(verifyPassword("geheim123", h)).toBe(true);
    expect(verifyPassword("falsch", h)).toBe(false);
    expect(hashPassword("geheim123")).not.toBe(h);
    expect(verifyPassword("x", "kaputt")).toBe(false);
  });
});
