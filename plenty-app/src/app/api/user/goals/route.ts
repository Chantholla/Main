import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const FIELD_BY_PERIOD: Record<string, "dailyGoal" | "weeklyGoal" | "monthlyGoal"> = {
  day: "dailyGoal",
  week: "weeklyGoal",
  month: "monthlyGoal",
};

export async function PATCH(req: NextRequest) {
  const user = await requireUser();
  const { period, value } = await req.json();
  const field = FIELD_BY_PERIOD[period];
  if (!field || typeof value !== "number" || value < 1) {
    return NextResponse.json({ error: "Invalid period or value" }, { status: 400 });
  }
  await prisma.user.update({ where: { id: user.id }, data: { [field]: Math.round(value) } });
  return NextResponse.json({ ok: true });
}
