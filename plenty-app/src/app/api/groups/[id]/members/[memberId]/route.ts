import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getMemberDetail, removeMember } from "@/lib/group";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string; memberId: string }> }
) {
  const user = await requireUser();
  const { id, memberId } = await ctx.params;
  try {
    const detail = await getMemberDetail(user.id, id, memberId);
    return NextResponse.json(detail);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string; memberId: string }> }
) {
  const user = await requireUser();
  const { id, memberId } = await ctx.params;
  await removeMember(user.id, id, memberId);
  return NextResponse.json({ ok: true });
}
