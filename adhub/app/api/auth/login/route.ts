import { NextResponse } from "next/server";
import { absolute } from "@/lib/url";
import { authenticate, membershipsOf } from "@/lib/accounts";
import { startSession } from "@/lib/session";

export async function POST(req: Request) {
  const f = await req.formData();
  const to = (p: string) => NextResponse.redirect(absolute(req, p), 303);
  const user = authenticate(String(f.get("email") ?? ""), String(f.get("password") ?? ""));
  const org = user ? membershipsOf(user.id)[0]?.org : null;
  if (!user || !org) {
    await new Promise((r) => setTimeout(r, 800)); // bremst Durchprobieren
    return to("/login?error=1");
  }
  const res = to("/");
  await startSession(res, user.id, org.id);
  return res;
}
