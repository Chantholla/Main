import { prisma } from "@/lib/prisma";
import { addDays, startOfDay, startOfMonth, startOfWeek } from "@/lib/dates";
import { computeChallengeProgress, checkChallengeProgress } from "@/lib/challenges";
import { computeStreak } from "@/lib/streak";
import { logProductForUser } from "@/lib/logging";
import { notifyGroupMemberLoggedForYou } from "@/lib/notificationScheduler";

export async function renameGroup(userId: string, groupId: string, name: string) {
  await assertMember(userId, groupId);
  return prisma.group.update({ where: { id: groupId }, data: { name } });
}

export async function removeMember(userId: string, groupId: string, memberId: string) {
  await assertMember(userId, groupId);
  await prisma.groupMember.delete({
    where: { groupId_userId: { groupId, userId: memberId } },
  });
}

export async function leaveGroup(userId: string, groupId: string) {
  await prisma.groupMember.delete({ where: { groupId_userId: { groupId, userId } } });
}

export async function logSharedMeal(
  loggedByUserId: string,
  groupId: string,
  productIds: string[],
  participantIds: string[]
) {
  await assertMember(loggedByUserId, groupId);
  const [logger, products] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: loggedByUserId } }),
    prisma.product.findMany({ where: { id: { in: productIds } } }),
  ]);
  const sharedMeal = await prisma.sharedMeal.create({
    data: {
      groupId,
      loggedById: loggedByUserId,
      items: { create: productIds.map((productId) => ({ productId })) },
      participants: { create: participantIds.map((userId) => ({ userId })) },
    },
  });

  const newBadgesByUser: Record<string, Awaited<ReturnType<typeof checkChallengeProgress>>> = {};
  for (const participantId of participantIds) {
    newBadgesByUser[participantId] = [];
    for (const productId of productIds) {
      const result = await logProductForUser(participantId, productId, {
        source: "shared",
        sharedMealId: sharedMeal.id,
      });
      newBadgesByUser[participantId].push(...result.newBadges);
    }
    if (participantId !== loggedByUserId) {
      await notifyGroupMemberLoggedForYou(
        logger.name,
        participantId,
        products.map((p) => p.naam)
      );
    }
  }

  return { sharedMeal, newBadgesByUser };
}

export type LeaderboardVariant = "week" | "month" | "year" | "improved-w" | "improved-m";

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

async function pointsInRange(userId: string, start: Date, end: Date) {
  const logs = await prisma.log.findMany({
    where: { userId, loggedFor: { gte: start, lte: end } },
    select: { points: true },
  });
  return logs.reduce((s, l) => s + l.points, 0);
}

export async function assertMember(userId: string, groupId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership) throw new Error("Not a member of this group");
}

export async function getGroupDetail(
  userId: string,
  groupId: string,
  leaderboard: LeaderboardVariant
) {
  await assertMember(userId, groupId);
  const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
  const members = await prisma.groupMember.findMany({
    where: { groupId },
    include: { user: true },
    orderBy: { joinedAt: "asc" },
  });

  const now = new Date();
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const prevWeekStart = addDays(weekStart, -7);
  const prevWeekEnd = addDays(weekStart, -1);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthStart = startOfMonth(prevMonthDate);
  const prevMonthEnd = endOfMonth(prevMonthDate);

  const rows = await Promise.all(
    members.map(async (m) => {
      const [weekPts, monthPts, yearPts, prevWeekPts, prevMonthPts, lastLog] = await Promise.all([
        pointsInRange(m.userId, weekStart, now),
        pointsInRange(m.userId, monthStart, now),
        pointsInRange(m.userId, yearStart, now),
        pointsInRange(m.userId, prevWeekStart, prevWeekEnd),
        pointsInRange(m.userId, prevMonthStart, prevMonthEnd),
        prisma.log.findFirst({
          where: { userId: m.userId },
          orderBy: { loggedFor: "desc" },
          select: { loggedFor: true },
        }),
      ]);
      let value: number;
      if (leaderboard === "week") value = weekPts;
      else if (leaderboard === "month") value = monthPts;
      else if (leaderboard === "year") value = yearPts;
      else if (leaderboard === "improved-w") value = weekPts - prevWeekPts;
      else value = monthPts - prevMonthPts;

      return {
        userId: m.userId,
        name: m.user.name,
        value,
        lastActive: lastLog?.loggedFor ?? null,
      };
    })
  );

  rows.sort((a, b) => b.value - a.value);
  const ranked = rows.map((r, i) => {
    let catchUp: string;
    if (i === 0) {
      const gap = r.value - (rows[1]?.value ?? 0);
      catchUp = rows.length > 1 ? `👑 ${gap} pt voorsprong op de rest` : "👑 Koploper";
    } else {
      const gap = rows[i - 1].value - r.value;
      catchUp = `${gap} pt tot plek ${i}`;
    }
    return { ...r, rank: i + 1, catchUp };
  });

  const activeChallengeRow = await prisma.userChallenge.findFirst({
    where: { groupId, scope: "group", completedAt: null },
    include: { challenge: true },
    orderBy: { startedAt: "desc" },
  });
  let activeChallenge = null;
  if (activeChallengeRow) {
    const { progress, target } = await computeChallengeProgress(activeChallengeRow.id);
    activeChallenge = {
      id: activeChallengeRow.id,
      title: activeChallengeRow.challenge.title,
      icon: activeChallengeRow.challenge.icon,
      description: activeChallengeRow.challenge.description,
      progress,
      target,
    };
  }

  const recentMeals = await prisma.sharedMeal.findMany({
    where: { groupId },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      loggedBy: { select: { name: true } },
      items: { include: { product: true } },
      participants: { include: { user: { select: { name: true } } } },
    },
  });

  return {
    group: { id: group.id, name: group.name, inviteCode: group.inviteCode },
    memberCount: members.length,
    members: ranked,
    activeChallenge,
    recentMeals: recentMeals.map((m) => ({
      id: m.id,
      loggedByName: m.loggedBy.name,
      createdAt: m.createdAt,
      items: m.items.map((i) => ({ id: i.productId, naam: i.product.naam, emoji: i.product.emoji })),
      participants: m.participants.map((p) => p.user.name),
    })),
  };
}

export async function getMemberDetail(userId: string, groupId: string, memberId: string) {
  await assertMember(userId, groupId);
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: memberId } },
    include: { user: true },
  });
  if (!membership) throw new Error("Member not found");

  const since = addDays(startOfDay(new Date()), -6);
  const logs = await prisma.log.findMany({
    where: { userId: memberId, loggedFor: { gte: since } },
    include: { product: true },
    orderBy: { loggedFor: "desc" },
  });

  const lastLog = await prisma.log.findFirst({
    where: { userId: memberId },
    orderBy: { loggedFor: "desc" },
    select: { loggedFor: true },
  });
  const { streak } = await computeStreak(memberId);

  return {
    name: membership.user.name,
    streak,
    lastActive: lastLog?.loggedFor ?? null,
    recentLogs: logs.map((l) => ({
      id: l.id,
      naam: l.product.naam,
      emoji: l.product.emoji,
      loggedFor: l.loggedFor,
    })),
  };
}
