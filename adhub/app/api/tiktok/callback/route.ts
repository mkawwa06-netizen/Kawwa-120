import { NextRequest, NextResponse } from "next/server";
import { connectWithCode } from "@/lib/tiktok";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const back = (p: string) => NextResponse.redirect(new URL(`/platforms?${p}`, req.url));
  const code = q.get("auth_code") || q.get("code");
  if (!code || q.get("state") !== req.cookies.get("t_state")?.value) return back("error=" + encodeURIComponent("Ungültiger Login-Vorgang"));
  try {
    await connectWithCode(code);
  } catch (e) {
    return back(`error=${encodeURIComponent((e as Error).message)}`);
  }
  const res = back("connected=tiktok");
  res.cookies.delete("t_state");
  return res;
}
