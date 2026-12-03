import { NextResponse } from "next/server";
import { deleteInvite } from "@/lib/accounts";
import { guard } from "@/lib/session";

export async function DELETE(_: Request, { params }: { params: { token: string } }) {
  const g = await guard("owner");
  if ("error" in g) return g.error;
  deleteInvite(g.s.org.id, params.token);
  return new NextResponse(null, { status: 204 });
}
