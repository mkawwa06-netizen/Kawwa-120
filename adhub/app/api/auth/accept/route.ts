import { NextResponse } from "next/server";
import { absolute } from "@/lib/url";
import { AccountError, acceptInvite } from "@/lib/accounts";
import { startSession } from "@/lib/session";

export async function POST(req: Request) {
  const f = await req.formData();
  const token = String(f.get("token") ?? "");
  try {
    const { user, orgId } = acceptInvite(token, { name: String(f.get("name") ?? ""), password: String(f.get("password") ?? "") });
    const res = NextResponse.redirect(absolute(req, "/?willkommen=1"), 303);
    await startSession(res, user.id, orgId);
    return res;
  } catch (e) {
    if (e instanceof AccountError) {
      if (e.code === "wrong_password") await new Promise((r) => setTimeout(r, 800));
      return NextResponse.redirect(absolute(req, `/einladung/${encodeURIComponent(token)}?error=${encodeURIComponent(e.message)}`), 303);
    }
    throw e;
  }
}
