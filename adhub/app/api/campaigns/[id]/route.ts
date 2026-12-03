import { NextResponse } from "next/server";
import { deleteCampaign, updateCampaign } from "@/lib/store";
import { guard } from "@/lib/session";
import { isSynced } from "@/lib/plain";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const g = await guard("member");
  if ("error" in g) return g.error;
  if (isSynced(params)) return NextResponse.json({ error: "Kampagnen aus deinem Konto kannst du hier nur ansehen." }, { status: 400 });
  const b = await req.json();
  const patch: Record<string, unknown> = {};
  if (["active", "paused", "draft", "ended"].includes(b.status)) patch.status = b.status;
  if (typeof b.name === "string" && b.name.trim()) patch.name = b.name.trim().slice(0, 150);
  if (Number(b.budget) >= 0 && b.budget !== undefined) patch.budget = Number(b.budget);
  const c = await updateCampaign(g.s.org.id, params.id, patch);
  return c ? NextResponse.json(c) : NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const g = await guard("member");
  if ("error" in g) return g.error;
  if (isSynced(params)) return NextResponse.json({ error: "Kampagnen aus deinem Konto kannst du hier nur ansehen." }, { status: 400 });
  await deleteCampaign(g.s.org.id, params.id);
  return new NextResponse(null, { status: 204 });
}
