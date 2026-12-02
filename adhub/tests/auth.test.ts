import { beforeEach, describe, expect, it } from "vitest";
import { checkPassword, createSession, verifySession } from "../lib/auth";

beforeEach(() => { process.env.ADHUB_PASSWORD = "geheim"; delete process.env.ADHUB_SESSION_SECRET; });

describe("auth", () => {
  it("prüft das Passwort", async () => {
    expect(await checkPassword("geheim")).toBe(true);
    expect(await checkPassword("falsch")).toBe(false);
    expect(await checkPassword("")).toBe(false);
  });
  it("akzeptiert eigene Sessions, lehnt manipulierte ab", async () => {
    const s = await createSession();
    expect(await verifySession(s)).toBe(true);
    expect(await verifySession(s.slice(0, -1) + (s.endsWith("0") ? "1" : "0"))).toBe(false);
    expect(await verifySession("9999999999999.abc")).toBe(false);
    expect(await verifySession(undefined)).toBe(false);
  });
  it("lehnt abgelaufene Sessions ab", async () => {
    const s = await createSession();
    const [, sig] = s.split(".");
    expect(await verifySession(`1000.${sig}`)).toBe(false);
  });
  it("ohne Passwort ist nichts gültig", async () => {
    const s = await createSession();
    delete process.env.ADHUB_PASSWORD;
    expect(await verifySession(s)).toBe(false);
    expect(await checkPassword("")).toBe(false);
  });
});
