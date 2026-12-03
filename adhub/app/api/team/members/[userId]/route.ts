import { NextResponse } from "next/server";
import { AccountError, removeMember, setRole } from "@/lib/accounts";
import { isRole } from "@/lib/roles";
import { guard } from "@/lib/session";

export async function PATCH(req: Request, { params }: { params: { userId: string } }) {
  const g = await guard("owner");
  if ("error" in g) return g.error;
  const b = await req.json();
  if (!isRole(b.role)) return NextResponse.json({ error: "Ungültige Rolle" }, { status: 400 });
  try { setRole(g.s.org.id, params.userId, b.role); return new NextResponse(null, { status: 204 }); }
  catch (e) { if (e instanceof AccountError) return NextResponse.json({ error: e.message }, { status: 400 }); throw e; }
}

export async function DELETE(_: Request, { params }: { params: { userId: string } }) {
  const g = await guard("viewer"); // Jeder darf sich selbst entfernen, nur Inhaber andere
  if ("error" in g) return g.error;
  if (params.userId !== g.s.user.id && g.s.role !== "owner") return NextResponse.json({ error: "Dafür fehlt dir die Berechtigung." }, { status: 403 });
  try { removeMember(g.s.org.id, params.userId); return new NextResponse(null, { status: 204 }); }
  catch (e) { if (e instanceof AccountError) return NextResponse.json({ error: e.message }, { status: 400 }); throw e; }
}
