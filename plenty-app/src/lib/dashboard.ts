import { prisma } from "@/lib/prisma";
import {
  addDays,
  dayKey,
  monthKey,
  startOfDay,
  startOfMonth,
  startOfWeek,
  weekKey,
} from "@/lib/dates";

export type Period = "day" | "week" | "month" | "alltime";

function monthsBetween(a: Date, b: Date) {
  return Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1);
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

function endOfWeek(start: Date) {
  return addDays(start, 6);
}

async function pointsInRange(userId: string, start: Date, end: Date) {
  const logs = await prisma.log.findMany({
    where: { userId, loggedFor: { gte: start, lte: end } },
    select: { points: true },
  });
  return logs.reduce((s, l) => s + l.points, 0);
}

export async function getPeriodRange(userId: string, period: Period, now: Date) {
  if (period === "day") {
    const start = startOfDay(now);
    return { start, end: start, prevStart: addDays(start, -1), prevEnd: addDays(start, -1) };
  }
  if (period === "week") {
    const start = startOfWeek(now);
    const end = endOfWeek(start);
    return { start, end, prevStart: addDays(start, -7), prevEnd: addDays(end, -7) };
  }
  if (period === "month") {
    const start = startOfMonth(now);
    const end = endOfMonth(now);
    const prevMonthDate = new Date(start.getFullYear(), start.getMonth() - 1, 1);
    return {
      start,
      end,
      prevStart: startOfMonth(prevMonthDate),
      prevEnd: endOfMonth(prevMonthDate),
    };
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return { start: startOfDay(user.createdAt), end: now, prevStart: null, prevEnd: null };
}

export async function getGoalForPeriod(userId: string, period: Period, now: Date) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (period === "day") return user.dailyGoal;
  if (period === "week") return user.weeklyGoal;
  if (period === "month") return user.monthlyGoal;
  const months = monthsBetween(user.createdAt, now);
  return user.monthlyGoal * months;
}

const PERIOD_LABELS: Record<Period, string> = {
  day: "Vandaag",
  week: "Deze week",
  month: "Deze maand",
  alltime: "Altijd",
};

export async function getDashboardOverview(userId: string, period: Period) {
  const now = new Date();
  const { start, end, prevStart, prevEnd } = await getPeriodRange(userId, period, now);
  const goal = await getGoalForPeriod(userId, period, now);

  const logs = await prisma.log.findMany({
    where: { userId, loggedFor: { gte: start, lte: end } },
    include: { product: true },
  });

  const current = logs.reduce((s, l) => s + l.points, 0);

  let trend: { delta: number; label: string } | null = null;
  if (prevStart && prevEnd) {
    const prevPoints = await pointsInRange(userId, prevStart, prevEnd);
    const label =
      period === "day" ? "gisteren" : period === "week" ? "vorige week" : "vorige maand";
    trend = { delta: current - prevPoints, label };
  }

  // category breakdown (% of logs per categorie)
  const catCounts: Record<string, number> = { fruit: 0, groente: 0, kruid: 0 };
  for (const l of logs) catCounts[l.product.categorie] = (catCounts[l.product.categorie] ?? 0) + 1;
  const totalLogs = logs.length || 1;
  const categoryBreakdown = {
    fruit: Math.round((catCounts.fruit / totalLogs) * 100),
    groente: Math.round((catCounts.groente / totalLogs) * 100),
    kruid: Math.round((catCounts.kruid / totalLogs) * 100),
  };

  // top 10
  const countByProduct = new Map<string, { product: (typeof logs)[number]["product"]; count: number }>();
  for (const l of logs) {
    const entry = countByProduct.get(l.productId);
    if (entry) entry.count += 1;
    else countByProduct.set(l.productId, { product: l.product, count: 1 });
  }
  const top10 = Array.from(countByProduct.values())
    .sort((a, b) => b.count - a.count || a.product.naam.localeCompare(b.product.naam))
    .slice(0, 10);

  // overview stat tiles
  const uniqueProducts = countByProduct.size;
  const newTried = logs.filter((l) => l.firstEver).length;
  const daysInRange = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  const avgPerDay = Math.round((current / daysInRange) * 10) / 10;

  const stats =
    period === "alltime"
      ? [
          { label: "Totaal ooit", value: current },
          { label: "Gem. per dag sinds start", value: avgPerDay },
          { label: "Unieke soorten", value: uniqueProducts },
        ]
      : [
          { label: PERIOD_LABELS[period].toLowerCase(), value: current },
          { label: "gem. / dag", value: avgPerDay },
          { label: "nieuw geprobeerd", value: newTried },
        ];

  // variety chart
  const chart: { label: string; value: number; goal: number; done: boolean }[] = [];
  if (period === "day" || period === "week") {
    const dailyGoal = await getGoalForPeriod(userId, "day", now);
    for (let i = 6; i >= 0; i--) {
      const d = addDays(startOfDay(now), -i);
      const dayLogs = await prisma.log.findMany({ where: { userId, loggedFor: d }, select: { points: true } });
      const value = dayLogs.reduce((s, l) => s + l.points, 0);
      chart.push({
        label: d.toLocaleDateString("nl-NL", { weekday: "short" }).slice(0, 2),
        value,
        goal: dailyGoal,
        done: value >= dailyGoal,
      });
    }
  } else if (period === "month") {
    const weeklyGoal = await getGoalForPeriod(userId, "week", now);
    for (let i = 3; i >= 0; i--) {
      const wStart = addDays(startOfWeek(now), -7 * i);
      const wEnd = endOfWeek(wStart);
      const value = await pointsInRange(userId, wStart, wEnd);
      chart.push({ label: `W${4 - i}`, value, goal: weeklyGoal, done: value >= weeklyGoal });
    }
  } else {
    const monthlyGoal = await getGoalForPeriod(userId, "month", now);
    for (let i = 5; i >= 0; i--) {
      const mDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = await pointsInRange(userId, startOfMonth(mDate), endOfMonth(mDate));
      chart.push({
        label: mDate.toLocaleDateString("nl-NL", { month: "short" }),
        value,
        goal: monthlyGoal,
        done: value >= monthlyGoal,
      });
    }
  }

  const subcategories = await prisma.product.findMany({
    select: { categorie: true, subcategorie: true },
    distinct: ["subcategorie"],
    orderBy: { subcategorie: "asc" },
  });
  const subcatByCategory: Record<string, string[]> = { fruit: [], groente: [], kruid: [] };
  for (const s of subcategories) subcatByCategory[s.categorie]?.push(s.subcategorie);

  return {
    period,
    periodLabel: PERIOD_LABELS[period],
    current,
    goal,
    trend,
    categoryBreakdown,
    subcatByCategory,
    stats,
    chart,
    top10: top10.map((t) => ({
      product: t.product,
      count: t.count,
    })),
  };
}

export { monthKey, weekKey, dayKey };
