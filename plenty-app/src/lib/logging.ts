import { prisma } from "@/lib/prisma";
import { pointsForTier, FIRST_TIME_BONUS } from "@/lib/points";
import { dayKey, startOfDay } from "@/lib/dates";
import { checkChallengeProgress } from "@/lib/challenges";

export type LogResult = {
  log: Awaited<ReturnType<typeof prisma.log.create>>;
  alreadyLoggedToday: boolean;
  firstEver: boolean;
  pointsEarned: number;
  newBadges: { key: string; name: string; icon: string; benefitText: string }[];
};

export async function logProductForUser(
  userId: string,
  productId: string,
  opts: { loggedFor?: Date; source?: string; sharedMealId?: string } = {}
): Promise<LogResult> {
  const loggedFor = startOfDay(opts.loggedFor ?? new Date());
  const source = opts.source ?? "manual";

  const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });

  const existingToday = await prisma.log.findFirst({
    where: { userId, productId, loggedFor },
  });

  if (existingToday) {
    return {
      log: existingToday,
      alreadyLoggedToday: true,
      firstEver: existingToday.firstEver,
      pointsEarned: 0,
      newBadges: [],
    };
  }

  const priorLog = await prisma.log.findFirst({ where: { userId, productId } });
  const firstEver = !priorLog;
  const points = pointsForTier(product.tier) + (firstEver ? FIRST_TIME_BONUS : 0);

  const log = await prisma.log.create({
    data: {
      userId,
      productId,
      loggedFor,
      source,
      points,
      firstEver,
      sharedMealId: opts.sharedMealId,
    },
  });

  const newBadges = await checkChallengeProgress(userId);

  return {
    log,
    alreadyLoggedToday: false,
    firstEver,
    pointsEarned: points,
    newBadges,
  };
}

export async function unlogProduct(userId: string, logId: string) {
  const log = await prisma.log.findUnique({ where: { id: logId } });
  if (!log || log.userId !== userId) return null;
  await prisma.log.delete({ where: { id: logId } });
  return log;
}

export function dayKeyOf(date: Date) {
  return dayKey(date);
}
