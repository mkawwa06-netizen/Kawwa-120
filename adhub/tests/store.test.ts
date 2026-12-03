import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { beforeAll, describe, expect, it } from "vitest";

let store: typeof import("../lib/store");
let accounts: typeof import("../lib/accounts");
let org1 = "", org2 = "";
beforeAll(async () => {
  process.chdir(mkdtempSync(path.join(tmpdir(), "adhub-")));
  store = await import("../lib/store");
  accounts = await import("../lib/accounts");
  org1 = accounts.registerAccount({ email: "a@x.de", name: "A", password: "passwort123", orgName: "Firma A" }).orgId;
  org2 = accounts.registerAccount({ email: "b@x.de", name: "B", password: "passwort123", orgName: "Firma B" }).orgId;
});

const base = { platform: "meta", status: "draft", budget: 1, spend: 0, impressions: 0, clicks: 0, conversions: 0, startDate: "2026-01-01", endDate: null } as const;

describe("store", () => {
  it("neue Firma bekommt Demodaten mit Tageswerten", async () => {
    const list = await store.listCampaigns(org1);
    expect(list.length).toBeGreaterThan(0);
    expect(list.some((c) => (c.daily?.length ?? 0) > 0)).toBe(true);
  });
  it("Firmen sehen nur ihre eigenen Daten", async () => {
    const c = await store.createCampaign(org1, { ...base, name: "geheim" });
    expect((await store.listCampaigns(org1)).some((x) => x.id === c.id)).toBe(true);
    expect((await store.listCampaigns(org2)).some((x) => x.id === c.id)).toBe(false);
    expect(await store.updateCampaign(org2, c.id, { name: "gehackt" })).toBeNull();
    await store.deleteCampaign(org2, c.id);
    expect((await store.listCampaigns(org1)).find((x) => x.id === c.id)?.name).toBe("geheim");
  });
  it("verliert bei vielen schnellen Schreibvorgängen nichts", async () => {
    const before = (await store.listCampaigns(org1)).length;
    await Promise.all(Array.from({ length: 20 }, (_, i) => store.createCampaign(org1, { ...base, name: "p" + i })));
    expect((await store.listCampaigns(org1)).length).toBe(before + 20);
  });
  it("Sync ersetzt nur die genannten Plattformen der eigenen Firma", async () => {
    const fresh = { ...base, id: "g_1", name: "echt", platform: "google" as const };
    await store.replacePlatformCampaigns(org1, ["google", "youtube"], [fresh]);
    const list = await store.listCampaigns(org1);
    expect(list.filter((c) => c.platform === "google" || c.platform === "youtube").map((c) => c.id)).toEqual(["g_1"]);
    expect(list.some((c) => c.platform === "meta")).toBe(true);
    expect((await store.listCampaigns(org2)).some((c) => c.platform === "google")).toBe(true); // andere Firma unberührt
  });
  it("Update und Löschen", async () => {
    const c = await store.createCampaign(org1, { ...base, name: "u" });
    expect((await store.updateCampaign(org1, c.id, { status: "active" }))?.status).toBe("active");
    expect(await store.updateCampaign(org1, "gibts-nicht", {})).toBeNull();
    await store.deleteCampaign(org1, c.id);
    expect((await store.listCampaigns(org1)).some((x) => x.id === c.id)).toBe(false);
  });
});
