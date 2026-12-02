import { NextResponse } from "next/server";
import { fetchCampaigns, getTokens, markSynced, missingConfig } from "@/lib/tiktok";
import { replacePlatformCampaigns } from "@/lib/store";

export async function POST() {
  if (missingConfig().length) return NextResponse.json({ error: "Konfiguration unvollständig" }, { status: 400 });
  if (!(await getTokens())) return NextResponse.json({ error: "TikTok ist nicht verbunden" }, { status: 401 });
  try {
    const campaigns = await fetchCampaigns();
    await replacePlatformCampaigns("tiktok", campaigns);
    await markSynced();
    return NextResponse.json({ synced: campaigns.length });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
