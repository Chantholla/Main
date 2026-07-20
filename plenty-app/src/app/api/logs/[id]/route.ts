import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { unlogProduct } from "@/lib/logging";

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const deleted = await unlogProduct(user.id, id);
  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
