import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const meal = await prisma.personalMeal.findUnique({ where: { id } });
  if (!meal || meal.userId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await prisma.personalMeal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
