import { NextResponse } from "next/server";
import { clearTokens } from "@/lib/tiktok";

export async function POST() {
  await clearTokens();
  return new NextResponse(null, { status: 204 });
}
