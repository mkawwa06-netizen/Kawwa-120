import { absolute } from "@/lib/url";
import { NextRequest, NextResponse } from "next/server";
import { connectWithCode } from "@/lib/meta";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const back = (p: string) => NextResponse.redirect(absolute(req, `/platforms?${p}`));
  if (q.get("error")) return back(`error=${encodeURIComponent(q.get("error_description") || q.get("error")!)}`);
  if (!q.get("code") || q.get("state") !== req.cookies.get("m_state")?.value) return back("error=" + encodeURIComponent("Ungültiger Login-Vorgang"));
  const s = await getSession();
  if (!s || !can(s.role, "owner")) return back("error=" + encodeURIComponent("Nur Inhaber dürfen Konten verbinden."));
  try {
    await connectWithCode(s.org.id, q.get("code")!);
  } catch (e) {
    return back(`error=${encodeURIComponent((e as Error).message)}`);
  }
  const res = back("connected=meta");
  res.cookies.delete("m_state");
  return res;
}
