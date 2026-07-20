import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logProductForUser } from "@/lib/logging";
import { startOfDay } from "@/lib/dates";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const meal = await prisma.personalMeal.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!meal || meal.userId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const results = [];
  for (const item of meal.items) {
    const result = await logProductForUser(user.id, item.productId, {
      loggedFor: startOfDay(new Date()),
      source: "meal",
    });
    results.push(result);
  }

  const newBadges = results.flatMap((r) => r.newBadges);
  const pointsEarned = results.reduce((sum, r) => sum + r.pointsEarned, 0);

  return NextResponse.json({ pointsEarned, newBadges });
}
