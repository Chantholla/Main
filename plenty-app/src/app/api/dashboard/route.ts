import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDashboardOverview, type Period } from "@/lib/dashboard";

export async function GET(req: NextRequest) {
  const user = await requireUser();
  const periodParam = req.nextUrl.searchParams.get("period");
  const period: Period = ["day", "week", "month", "alltime"].includes(periodParam ?? "")
    ? (periodParam as Period)
    : "week";
  const overview = await getDashboardOverview(user.id, period);
  return NextResponse.json(overview);
}
