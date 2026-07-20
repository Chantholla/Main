import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getBadgesOverview } from "@/lib/badges";

export async function GET() {
  const user = await requireUser();
  const badges = await getBadgesOverview(user.id);
  return NextResponse.json({ badges });
}
