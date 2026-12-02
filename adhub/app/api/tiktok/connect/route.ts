import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { authUrl, missingConfig } from "@/lib/tiktok";

export async function GET(req: Request) {
  const miss = missingConfig();
  if (miss.length) return NextResponse.redirect(new URL(`/platforms?error=${encodeURIComponent("Fehlende Konfiguration: " + miss.join(", "))}`, req.url));
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authUrl(state));
  res.cookies.set("t_state", state, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
