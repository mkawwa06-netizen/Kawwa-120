import { NextResponse } from "next/server";
import { syncPlatform } from "@/lib/sync";

export async function POST() {
  const r = await syncPlatform("google");
  if (r.ok) return NextResponse.json({ synced: r.synced });
  const status = r.error ? 502 : r.skipped === "nicht verbunden" ? 401 : 400;
  return NextResponse.json({ error: r.error ?? "Plattform " + r.skipped }, { status });
}
