import { NextResponse } from "next/server";
import { absolute } from "@/lib/url";
import { randomBytes } from "crypto";
import { authUrl, missingConfig } from "@/lib/tiktok";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";

export async function GET(req: Request) {
  const back = (m: string) => NextResponse.redirect(absolute(req, `/platforms?error=${encodeURIComponent(m)}`));
  const s = await getSession();
  if (!s) return NextResponse.redirect(absolute(req, "/login"));
  if (!can(s.role, "owner")) return back("Nur Inhaber dürfen Konten verbinden.");
  const miss = missingConfig();
  if (miss.length) return back("Das ist noch nicht eingerichtet. Bitte melde dich bei der Person, die AdHub für dich betreut.");
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authUrl(state));
  res.cookies.set("t_state", state, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
