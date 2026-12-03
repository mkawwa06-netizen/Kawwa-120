import { NextResponse } from "next/server";
import { clearTokens } from "@/lib/tiktok";
import { guard } from "@/lib/session";

export async function POST() {
  const g = await guard("owner");
  if ("error" in g) return g.error;
  await clearTokens(g.s.org.id);
  return new NextResponse(null, { status: 204 });
}
