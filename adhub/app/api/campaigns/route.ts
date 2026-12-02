import { NextResponse } from "next/server";
import { createCampaign, listCampaigns } from "@/lib/store";
import { PLATFORMS, Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await listCampaigns());
}

export async function POST(req: Request) {
  const b = await req.json();
  const budget = Number(b.budget);
  if (!b.name?.trim() || !(b.platform in PLATFORMS) || !(budget >= 0)) {
    return NextResponse.json({ error: "Ungültige Eingabe" }, { status: 400 });
  }
  const c = await createCampaign({
    name: String(b.name).trim(),
    platform: b.platform as Platform,
    status: "draft",
    budget,
    spend: 0, impressions: 0, clicks: 0, conversions: 0,
    startDate: b.startDate || new Date().toISOString().slice(0, 10),
    endDate: b.endDate || null,
  });
  return NextResponse.json(c, { status: 201 });
}
