import { prisma } from "@/lib/prisma";
import { addDays, dayKey, startOfDay } from "@/lib/dates";
import { isInSeason } from "@/lib/season";

type Candidate = {
  id: string;
  userId: string;
  productId: string;
  loggedFor: Date;
  firstEver: boolean;
  points: number;
  product: {
    naam: string;
    subcategorie: string;
    tier: string;
    seizoenStartMaand: number;
    seizoenEindMaand: number;
  };
};

async function getUserGroupIds(userId: string): Promise<string[]> {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    select: { groupId: true },
  });
  return memberships.map((m) => m.groupId);
}

async function candidateLogs(
  scope: string,
  userId: string,
  groupId: string | null,
  windowStart: Date,
  windowEnd: Date
): Promise<Candidate[]> {
  let userIds: string[] = [userId];
  if (scope === "group" && groupId) {
    const members = await prisma.groupMember.findMany({
      where: { groupId },
      select: { userId: true },
    });
    userIds = members.map((m) => m.userId);
  }
  return prisma.log.findMany({
    where: {
      userId: { in: userIds },
      loggedFor: { gte: windowStart, lte: windowEnd },
    },
    include: {
      product: {
        select: {
          naam: true,
          subcategorie: true,
          tier: true,
          seizoenStartMaand: true,
          seizoenEindMaand: true,
        },
      },
    },
  });
}

/**
 * Rainbow Week and Kids-vs-Ouders are simplified for this beta: the source data has
 * no color-group or family-role fields, so they're approximated with subcategory
 * diversity and group point totals respectively. See prisma/seed.ts for details.
 */
function evaluate(
  criteriaType: string,
  params: Record<string, unknown>,
  logs: Candidate[]
): number {
  switch (criteriaType) {
    case "subcategory_group_count": {
      const subs = params.subcategories as string[];
      const set = new Set(
        logs.filter((l) => subs.includes(l.product.subcategorie)).map((l) => l.productId)
      );
      return set.size;
    }
    case "distinct_subcategory_count": {
      return new Set(logs.map((l) => l.product.subcategorie)).size;
    }
    case "all_of_subcategories": {
      const required = new Set(params.subcategories as string[]);
      const covered = new Set(
        logs.map((l) => l.product.subcategorie).filter((s) => required.has(s))
      );
      return covered.size;
    }
    case "new_subcategory_count": {
      // counted elsewhere (needs "never logged before" context); approximated below
      return logs.length > 0 ? 1 : 0;
    }
    case "in_season_count": {
      const set = new Set(
        logs
          .filter((l) =>
            isInSeason(l.product.seizoenStartMaand, l.product.seizoenEindMaand, l.loggedFor)
          )
          .map((l) => l.productId)
      );
      return set.size;
    }
    case "tier_count": {
      const tier = params.tier as string;
      const set = new Set(logs.filter((l) => l.product.tier === tier).map((l) => l.productId));
      return set.size;
    }
    case "group_points_total": {
      return logs.reduce((sum, l) => sum + l.points, 0);
    }
    case "first_time_count": {
      return logs.filter((l) => l.firstEver).length;
    }
    case "distinct_start_letters": {
      return new Set(logs.map((l) => l.product.naam.trim()[0]?.toUpperCase())).size;
    }
    case "new_product_streak_days": {
      const days = Array.from(
        new Set(logs.filter((l) => l.firstEver).map((l) => dayKey(l.loggedFor)))
      ).sort();
      let longest = 1;
      let current = 1;
      for (let i = 1; i < days.length; i++) {
        const prev = new Date(days[i - 1]);
        const next = addDays(prev, 1);
        if (dayKey(next) === days[i]) {
          current += 1;
          longest = Math.max(longest, current);
        } else {
          current = 1;
        }
      }
      return days.length === 0 ? 0 : longest;
    }
    case "comeback_after_miss": {
      const daysWithLogs = new Set(logs.map((l) => dayKey(l.loggedFor)));
      const sortedDays = Array.from(daysWithLogs).sort();
      if (sortedDays.length === 0) return 0;
      let gapEndsAt: string | null = null;
      for (let i = 1; i < sortedDays.length; i++) {
        const prev = new Date(sortedDays[i - 1]);
        const expectedNext = dayKey(addDays(prev, 1));
        if (expectedNext !== sortedDays[i]) {
          gapEndsAt = sortedDays[i];
        }
      }
      if (!gapEndsAt) return 0;
      const afterGap = logs.filter((l) => dayKey(l.loggedFor) >= gapEndsAt!);
      return new Set(afterGap.map((l) => l.productId)).size;
    }
    default:
      return 0;
  }
}

async function newSubcategoryProgress(
  userId: string,
  logs: Candidate[],
  windowStart: Date
): Promise<number> {
  const priorSubs = new Set(
    (
      await prisma.log.findMany({
        where: { userId, loggedFor: { lt: windowStart } },
        select: { product: { select: { subcategorie: true } } },
      })
    ).map((l) => l.product.subcategorie)
  );
  const newlyReached = new Set(
    logs.map((l) => l.product.subcategorie).filter((s) => !priorSubs.has(s))
  );
  return newlyReached.size > 0 ? 1 : 0;
}

async function shareMealCountProgress(
  groupId: string | null,
  windowStart: Date,
  windowEnd: Date
): Promise<number> {
  if (!groupId) return 0;
  return prisma.sharedMeal.count({
    where: { groupId, createdAt: { gte: windowStart, lte: windowEnd } },
  });
}

export type NewBadge = { key: string; name: string; icon: string; benefitText: string };

export async function checkChallengeProgress(userId: string): Promise<NewBadge[]> {
  const groupIds = await getUserGroupIds(userId);
  const active = await prisma.userChallenge.findMany({
    where: {
      completedAt: null,
      OR: [
        { userId, scope: "individual" },
        { scope: "group", groupId: { in: groupIds } },
      ],
    },
    include: { challenge: { include: { badge: true } } },
  });

  const newBadges: NewBadge[] = [];

  for (const uc of active) {
    const windowStart = startOfDay(uc.startedAt);
    const windowEnd = addDays(windowStart, uc.challenge.durationDays);
    if (new Date() > windowEnd) continue; // expired, leave as-is

    const logs = await candidateLogs(uc.scope, uc.userId, uc.groupId, windowStart, windowEnd);
    const params = JSON.parse(uc.challenge.criteriaParams) as Record<string, unknown>;

    let progress: number;
    if (uc.challenge.criteriaType === "new_subcategory_count") {
      progress = await newSubcategoryProgress(uc.userId, logs, windowStart);
    } else if (uc.challenge.criteriaType === "shared_meal_count") {
      progress = await shareMealCountProgress(uc.groupId, windowStart, windowEnd);
    } else {
      progress = evaluate(uc.challenge.criteriaType, params, logs);
    }

    const completed = progress >= uc.challenge.target;
    await prisma.userChallenge.update({
      where: { id: uc.id },
      data: {
        progress,
        completedAt: completed ? new Date() : null,
      },
    });

    if (completed) {
      await prisma.userBadge.create({
        data: { userId: uc.userId, badgeId: uc.challenge.badgeId },
      });
      if (uc.userId === userId) {
        newBadges.push({
          key: uc.challenge.key,
          name: uc.challenge.badge.name,
          icon: uc.challenge.badge.icon,
          benefitText: uc.challenge.badge.benefitText,
        });
      }
    }
  }

  return newBadges;
}

export async function computeChallengeProgress(
  userChallengeId: string
): Promise<{ progress: number; target: number }> {
  const uc = await prisma.userChallenge.findUniqueOrThrow({
    where: { id: userChallengeId },
    include: { challenge: true },
  });
  const windowStart = startOfDay(uc.startedAt);
  const windowEnd = addDays(windowStart, uc.challenge.durationDays);
  const logs = await candidateLogs(uc.scope, uc.userId, uc.groupId, windowStart, windowEnd);
  const params = JSON.parse(uc.challenge.criteriaParams) as Record<string, unknown>;

  let progress: number;
  if (uc.challenge.criteriaType === "new_subcategory_count") {
    progress = await newSubcategoryProgress(uc.userId, logs, windowStart);
  } else if (uc.challenge.criteriaType === "shared_meal_count") {
    progress = await shareMealCountProgress(uc.groupId, windowStart, windowEnd);
  } else {
    progress = evaluate(uc.challenge.criteriaType, params, logs);
  }
  return { progress, target: uc.challenge.target };
}
