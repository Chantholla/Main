import { prisma } from "@/lib/prisma";

export async function getUserGroups(userId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    include: { group: true },
    orderBy: { joinedAt: "asc" },
  });
  return memberships.map((m) => m.group);
}

function randomInviteCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function createGroup(userId: string, name: string) {
  let inviteCode = randomInviteCode();
  // extremely unlikely to collide, but guard anyway
  while (await prisma.group.findUnique({ where: { inviteCode } })) {
    inviteCode = randomInviteCode();
  }
  return prisma.$transaction(async (tx) => {
    const group = await tx.group.create({ data: { name, inviteCode } });
    await tx.groupMember.create({ data: { groupId: group.id, userId } });
    return group;
  });
}
