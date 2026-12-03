import { NextResponse } from "next/server";
import { absolute } from "@/lib/url";
import { membershipsOf } from "@/lib/accounts";
import { getSession, startSession } from "@/lib/session";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.redirect(absolute(req, "/login"), 303);
  const orgId = String((await req.formData()).get("org") ?? "");
  const res = NextResponse.redirect(absolute(req, "/"), 303);
  if (membershipsOf(s.user.id).some((m) => m.org.id === orgId)) await startSession(res, s.user.id, orgId);
  return res;
}
