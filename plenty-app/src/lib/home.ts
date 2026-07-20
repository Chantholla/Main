import { prisma } from "@/lib/prisma";
import { addDays, startOfDay, startOfWeek } from "@/lib/dates";
import { computeStreak } from "@/lib/streak";
import { getQuickAddProducts, getTryNewProducts } from "@/lib/products";
import { computeChallengeProgress } from "@/lib/challenges";

export async function getPointsSince(userId: string, since: Date, until?: Date) {
  const logs = await prisma.log.findMany({
    where: {
      userId,
      loggedFor: until ? { gte: since, lte: until } : { gte: since },
    },
    select: { points: true },
  });
  return logs.reduce((sum, l) => sum + l.points, 0);
}

export async function getLogsForDay(userId: string, day: Date) {
  const start = startOfDay(day);
  return prisma.log.findMany({
    where: { userId, loggedFor: start },
    include: { product: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getHomeState(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const now = new Date();
  const today = startOfDay(now);
  const yesterday = addDays(today, -1);
  const weekStart = startOfWeek(now);

  const [
    quickAdd,
    tryNew,
    todayLogs,
    yesterdayLogs,
    todayPoints,
    weekPoints,
    streakInfo,
    personalMeals,
    activeChallenge,
  ] = await Promise.all([
    getQuickAddProducts(userId),
    getTryNewProducts(userId),
    getLogsForDay(userId, today),
    getLogsForDay(userId, yesterday),
    getPointsSince(userId, today),
    getPointsSince(userId, weekStart),
    computeStreak(userId, now),
    prisma.personalMeal.findMany({
      where: { userId },
      include: { items: { include: { product: true } } },
    }),
    prisma.userChallenge.findFirst({
      where: { userId, scope: "individual", completedAt: null },
      include: { challenge: { include: { badge: true } } },
      orderBy: { startedAt: "desc" },
    }),
  ]);

  let activeChallengeData = null;
  if (activeChallenge) {
    const { progress, target } = await computeChallengeProgress(activeChallenge.id);
    activeChallengeData = {
      id: activeChallenge.id,
      title: activeChallenge.challenge.title,
      icon: activeChallenge.challenge.icon,
      description: activeChallenge.challenge.description,
      progress,
      target,
    };
  }

  return {
    user: {
      name: user.name,
      dailyGoal: user.dailyGoal,
      weeklyGoal: user.weeklyGoal,
    },
    quickAdd,
    tryNew,
    todayLogs,
    yesterdayLogs,
    todayPoints,
    weekPoints,
    streak: streakInfo.streak,
    freeDayUsedThisWeek: streakInfo.freeDayUsedThisWeek,
    personalMeals,
    activeChallenge: activeChallengeData,
  };
}
