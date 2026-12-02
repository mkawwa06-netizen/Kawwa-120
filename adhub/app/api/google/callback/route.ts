import { NextRequest, NextResponse } from "next/server";
import { connectWithCode } from "@/lib/google";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const back = (p: string) => NextResponse.redirect(new URL(`/platforms?${p}`, req.url));
  if (q.get("error")) return back(`error=${encodeURIComponent(q.get("error")!)}`);
  if (!q.get("code") || q.get("state") !== req.cookies.get("g_state")?.value) return back("error=" + encodeURIComponent("Ungültiger Login-Vorgang"));
  try {
    await connectWithCode(q.get("code")!);
  } catch (e) {
    return back(`error=${encodeURIComponent((e as Error).message)}`);
  }
  const res = back("connected=google");
  res.cookies.delete("g_state");
  return res;
}
