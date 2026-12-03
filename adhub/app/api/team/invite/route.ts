import { NextResponse } from "next/server";
import { AccountError, createInvite } from "@/lib/accounts";
import { isRole } from "@/lib/roles";
import { guard } from "@/lib/session";

export async function POST(req: Request) {
  const g = await guard("owner");
  if ("error" in g) return g.error;
  const b = await req.json();
  if (!isRole(b.role)) return NextResponse.json({ error: "Ungültige Rolle" }, { status: 400 });
  try {
    return NextResponse.json(createInvite(g.s.org, g.s.user.id, String(b.email ?? ""), b.role), { status: 201 });
  } catch (e) {
    if (e instanceof AccountError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
