import { prisma } from "@/lib/prisma";
import { addDays, dayKey, isSameDay, startOfDay, weekKey } from "@/lib/dates";

export async function computeStreak(userId: string, at: Date = new Date()) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { createdAt: true },
  });
  const accountStart = startOfDay(user?.createdAt ?? at);

  const logs = await prisma.log.findMany({
    where: { userId },
    select: { loggedFor: true },
  });
  const loggedDays = new Set(logs.map((l) => dayKey(l.loggedFor)));

  let streak = 0;
  let day = startOfDay(at);
  const usedFreeDayForWeek = new Set<string>();

  // Safety cap: no reasonable streak exceeds a few years of daily logging.
  for (let i = 0; i < 3650; i++) {
    if (day < accountStart) break; // days before signup can't count as a miss

    const key = dayKey(day);
    const wk = weekKey(day);

    if (loggedDays.has(key)) {
      streak += 1;
    } else if (isSameDay(day, at)) {
      // Today isn't over yet — not logging (yet) doesn't break the streak.
    } else if (!usedFreeDayForWeek.has(wk)) {
      usedFreeDayForWeek.add(wk);
    } else {
      break;
    }
    day = addDays(day, -1);
  }

  const freeDayUsedThisWeek = usedFreeDayForWeek.has(weekKey(at));
  return { streak, freeDayUsedThisWeek };
}
