import { NextResponse } from "next/server";
import { deleteCampaign, updateCampaign } from "@/lib/store";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const b = await req.json();
  const patch: Record<string, unknown> = {};
  if (["active", "paused", "draft", "ended"].includes(b.status)) patch.status = b.status;
  if (typeof b.name === "string" && b.name.trim()) patch.name = b.name.trim();
  if (Number(b.budget) >= 0 && b.budget !== undefined) patch.budget = Number(b.budget);
  const c = await updateCampaign(params.id, patch);
  return c ? NextResponse.json(c) : NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  await deleteCampaign(params.id);
  return new NextResponse(null, { status: 204 });
}
