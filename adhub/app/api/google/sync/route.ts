import { NextResponse } from "next/server";
import { syncPlatform } from "@/lib/sync";
import { guard } from "@/lib/session";

export async function POST() {
  const g = await guard("member");
  if ("error" in g) return g.error;
  const r = await syncPlatform(g.s.org.id, "google");
  if (r.ok) return NextResponse.json({ synced: r.synced });
  const status = r.error ? 502 : r.skipped === "nicht verbunden" ? 401 : 400;
  return NextResponse.json({ error: r.error ?? "Plattform " + r.skipped }, { status });
}
