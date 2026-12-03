import { NextResponse } from "next/server";
import { absolute } from "@/lib/url";
import { AccountError, registerAccount } from "@/lib/accounts";
import { startSession } from "@/lib/session";

export async function POST(req: Request) {
  const f = await req.formData();
  const offer = String(f.get("offer") ?? "");
  const back = (msg: string) => NextResponse.redirect(absolute(req, `/registrieren?error=${encodeURIComponent(msg)}${offer ? `&angebot=${encodeURIComponent(offer)}` : ""}`), 303);
  try {
    const { user, orgId } = registerAccount({
      email: String(f.get("email") ?? ""), name: String(f.get("name") ?? ""), password: String(f.get("password") ?? ""),
      orgName: String(f.get("org") ?? ""), offer,
    });
    const res = NextResponse.redirect(absolute(req, "/?willkommen=1"), 303);
    await startSession(res, user.id, orgId);
    return res;
  } catch (e) {
    if (e instanceof AccountError) return back(e.message);
    throw e;
  }
}
