import { NextRequest, NextResponse } from "next/server";
import { connectWithCode } from "@/lib/meta";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const back = (p: string) => NextResponse.redirect(new URL(`/platforms?${p}`, req.url));
  if (q.get("error")) return back(`error=${encodeURIComponent(q.get("error_description") || q.get("error")!)}`);
  if (!q.get("code") || q.get("state") !== req.cookies.get("m_state")?.value) return back("error=" + encodeURIComponent("Ungültiger Login-Vorgang"));
  try {
    await connectWithCode(q.get("code")!);
  } catch (e) {
    return back(`error=${encodeURIComponent((e as Error).message)}`);
  }
  const res = back("connected=meta");
  res.cookies.delete("m_state");
  return res;
}
