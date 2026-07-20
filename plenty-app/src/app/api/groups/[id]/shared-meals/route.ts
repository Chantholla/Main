import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { logSharedMeal } from "@/lib/group";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const { productIds, participantIds } = await req.json();
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return NextResponse.json({ error: "productIds is required" }, { status: 400 });
  }
  if (!Array.isArray(participantIds) || participantIds.length === 0) {
    return NextResponse.json({ error: "participantIds is required" }, { status: 400 });
  }
  const { sharedMeal, newBadgesByUser } = await logSharedMeal(
    user.id,
    id,
    productIds,
    participantIds
  );
  return NextResponse.json({ sharedMeal, newBadges: newBadgesByUser[user.id] ?? [] });
}
