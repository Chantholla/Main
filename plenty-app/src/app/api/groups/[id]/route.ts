import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGroupDetail, type LeaderboardVariant } from "@/lib/group";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const lb = (req.nextUrl.searchParams.get("leaderboard") as LeaderboardVariant) ?? "week";
  try {
    const detail = await getGroupDetail(user.id, id, lb);
    return NextResponse.json(detail);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
