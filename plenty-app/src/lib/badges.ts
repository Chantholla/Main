import { prisma } from "@/lib/prisma";
import { computeChallengeProgress } from "@/lib/challenges";

export async function getBadgesOverview(userId: string) {
  const badges = await prisma.badge.findMany({
    include: { challenge: true },
    orderBy: { name: "asc" },
  });

  const earnedCounts = await prisma.userBadge.groupBy({
    by: ["badgeId"],
    where: { userId },
    _count: { badgeId: true },
  });
  const countMap = new Map(earnedCounts.map((e) => [e.badgeId, e._count.badgeId]));

  const activeChallenges = await prisma.userChallenge.findMany({
    where: { userId, completedAt: null },
    include: { challenge: true },
  });
  const activeByBadge = new Map(activeChallenges.map((uc) => [uc.challenge.badgeId, uc]));

  const result = [];
  for (const badge of badges) {
    const count = countMap.get(badge.id) ?? 0;
    const active = activeByBadge.get(badge.id);
    let progress = 0;
    const target = badge.challenge?.target ?? 1;
    if (active) {
      const p = await computeChallengeProgress(active.id);
      progress = p.progress;
    }
    result.push({
      key: badge.key,
      name: badge.name,
      icon: badge.icon,
      benefitText: badge.benefitText,
      challengeTitle: badge.challenge?.title ?? null,
      earned: count > 0,
      count,
      progress,
      target,
    });
  }
  return result;
}
