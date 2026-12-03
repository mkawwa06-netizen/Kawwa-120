import { afterEach, describe, expect, it } from "vitest";
import { absolute } from "../lib/url";

const req = (url: string, headers: Record<string, string> = {}) => new Request(url, { headers });
afterEach(() => { delete process.env.APP_URL; });

describe("absolute", () => {
  it("nutzt APP_URL, wenn gesetzt", () => {
    process.env.APP_URL = "https://adhub.example.com";
    expect(absolute(req("http://0.0.0.0:3000/x"), "/login").href).toBe("https://adhub.example.com/login");
  });
  it("nutzt die Header des Proxys statt 0.0.0.0", () => {
    const r = req("http://0.0.0.0:3000/x", { host: "adhub.onrender.com", "x-forwarded-proto": "https" });
    expect(absolute(r, "/login?error=1").href).toBe("https://adhub.onrender.com/login?error=1");
    expect(absolute(req("http://0.0.0.0:3000/", { "x-forwarded-host": "kunde.de", host: "intern:3000", "x-forwarded-proto": "https,http" }), "/").href).toBe("https://kunde.de/");
  });
  it("lokal bleibt es bei http", () => {
    expect(absolute(req("http://0.0.0.0:3000/", { host: "localhost:3000" }), "/team").href).toBe("http://localhost:3000/team");
  });
});
