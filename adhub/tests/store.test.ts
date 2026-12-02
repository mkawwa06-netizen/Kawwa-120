import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { beforeAll, describe, expect, it } from "vitest";

let store: typeof import("../lib/store");
beforeAll(async () => {
  process.chdir(mkdtempSync(path.join(tmpdir(), "adhub-")));
  store = await import("../lib/store");
});

const base = { platform: "meta", status: "draft", budget: 1, spend: 0, impressions: 0, clicks: 0, conversions: 0, startDate: "2026-01-01", endDate: null } as const;

describe("store", () => {
  it("legt beim ersten Lesen Demodaten mit Tageswerten an", async () => {
    const list = await store.listCampaigns();
    expect(list.length).toBeGreaterThan(0);
    expect(list.some((c) => (c.daily?.length ?? 0) > 0)).toBe(true);
  });
  it("verliert bei parallelen Schreibvorgängen nichts", async () => {
    const before = (await store.listCampaigns()).length;
    await Promise.all(Array.from({ length: 20 }, (_, i) => store.createCampaign({ ...base, name: "p" + i })));
    expect((await store.listCampaigns()).length).toBe(before + 20);
  });
  it("Sync ersetzt nur die genannten Plattformen", async () => {
    const fresh = { ...base, id: "g_1", name: "echt", platform: "google" as const };
    await store.replacePlatformCampaigns(["google", "youtube"], [fresh]);
    const list = await store.listCampaigns();
    expect(list.filter((c) => c.platform === "google" || c.platform === "youtube").map((c) => c.id)).toEqual(["g_1"]);
    expect(list.some((c) => c.platform === "meta")).toBe(true);
  });
  it("Update und Löschen", async () => {
    const c = await store.createCampaign({ ...base, name: "u" });
    expect((await store.updateCampaign(c.id, { status: "active" }))?.status).toBe("active");
    expect(await store.updateCampaign("gibts-nicht", {})).toBeNull();
    await store.deleteCampaign(c.id);
    expect((await store.listCampaigns()).some((x) => x.id === c.id)).toBe(false);
  });
});
