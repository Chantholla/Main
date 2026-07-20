import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { logProductForUser } from "@/lib/logging";
import { getPointsSince } from "@/lib/home";
import { addDays, startOfDay } from "@/lib/dates";
import { randomCelebrationMessage } from "@/lib/messages";

export async function POST(req: NextRequest) {
  const user = await requireUser();
  const body = await req.json();
  const productId = String(body.productId ?? "");
  const day = body.day === "yesterday" ? "yesterday" : "today";
  const source = typeof body.source === "string" ? body.source : "manual";

  if (!productId) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  const today = startOfDay(new Date());
  const loggedFor = day === "yesterday" ? addDays(today, -1) : today;

  const beforePoints = day === "today" ? await getPointsSince(user.id, today) : 0;

  const result = await logProductForUser(user.id, productId, { loggedFor, source });

  let goalReached = false;
  let celebrationMessage: string | undefined;
  if (day === "today" && !result.alreadyLoggedToday) {
    const afterPoints = beforePoints + result.pointsEarned;
    if (beforePoints < user.dailyGoal && afterPoints >= user.dailyGoal) {
      goalReached = true;
      celebrationMessage = randomCelebrationMessage();
    }
  }

  return NextResponse.json({
    alreadyLoggedToday: result.alreadyLoggedToday,
    firstEver: result.firstEver,
    pointsEarned: result.pointsEarned,
    newBadges: result.newBadges,
    goalReached,
    celebrationMessage,
    logId: result.log.id,
  });
}
