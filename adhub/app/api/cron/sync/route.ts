import { NextResponse } from "next/server";
import { syncEverything } from "@/lib/sync";

export const dynamic = "force-dynamic";

// Für externe Scheduler (z. B. Cron-Dienst): Authorization: Bearer <CRON_SECRET>
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 401 });
  }
  return NextResponse.json(await syncEverything());
}
