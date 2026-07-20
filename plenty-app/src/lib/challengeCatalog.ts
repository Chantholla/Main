import { prisma } from "@/lib/prisma";
import { computeChallengeProgress } from "@/lib/challenges";

const THEME_LABELS: Record<string, string> = {
  elementen: "Elementen",
  diversiteit: "Diversiteit",
  seizoen: "Seizoen",
  sociaal: "Sociaal",
  ontdek: "Ontdek",
  streak: "Streak",
};
const THEME_ORDER = ["elementen", "diversiteit", "seizoen", "sociaal", "ontdek", "streak"];

export async function getChallengeCatalog(userId: string) {
  const challenges = await prisma.challenge.findMany({ include: { badge: true } });
  const activeUserChallenges = await prisma.userChallenge.findMany({
    where: { userId, completedAt: null },
  });
  const activeByChallenge = new Map(activeUserChallenges.map((uc) => [uc.challengeId, uc]));

  const withProgress = await Promise.all(
    challenges.map(async (c) => {
      const active = activeByChallenge.get(c.id);
      let activeInfo = null;
      if (active) {
        const { progress, target } = await computeChallengeProgress(active.id);
        activeInfo = { scope: active.scope, progress, target };
      }
      return {
        id: c.id,
        key: c.key,
        title: c.title,
        description: c.description,
        theme: c.theme,
        icon: c.icon,
        target: c.target,
        badge: { name: c.badge.name, icon: c.badge.icon, benefitText: c.badge.benefitText },
        active: activeInfo,
      };
    })
  );

  const byTheme = THEME_ORDER.map((theme) => ({
    theme,
    label: THEME_LABELS[theme],
    challenges: withProgress.filter((c) => c.theme === theme),
  })).filter((g) => g.challenges.length > 0);

  return byTheme;
}

export async function startChallenge(
  userId: string,
  challengeId: string,
  scope: "individual" | "group",
  groupId?: string
) {
  const existing = await prisma.userChallenge.findFirst({
    where: {
      userId,
      challengeId,
      scope,
      completedAt: null,
      ...(scope === "group" ? { groupId } : {}),
    },
  });
  if (existing) return existing;

  return prisma.userChallenge.create({
    data: {
      userId,
      challengeId,
      scope,
      groupId: scope === "group" ? groupId : null,
    },
  });
}
