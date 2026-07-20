import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { leaveGroup } from "@/lib/group";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await ctx.params;
  await leaveGroup(user.id, id);
  return NextResponse.json({ ok: true });
}
