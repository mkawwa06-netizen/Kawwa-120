import { absolute } from "@/lib/url";
import { NextRequest, NextResponse } from "next/server";
import { connectWithCode } from "@/lib/tiktok";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const back = (p: string) => NextResponse.redirect(absolute(req, `/platforms?${p}`));
  const code = q.get("auth_code") || q.get("code");
  if (!code || q.get("state") !== req.cookies.get("t_state")?.value) return back("error=" + encodeURIComponent("Ungültiger Login-Vorgang"));
  const s = await getSession();
  if (!s || !can(s.role, "owner")) return back("error=" + encodeURIComponent("Nur Inhaber dürfen Konten verbinden."));
  try {
    await connectWithCode(s.org.id, code);
  } catch (e) {
    return back(`error=${encodeURIComponent((e as Error).message)}`);
  }
  const res = back("connected=tiktok");
  res.cookies.delete("t_state");
  return res;
}
