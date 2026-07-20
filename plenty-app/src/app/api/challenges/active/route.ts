import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeChallengeProgress } from "@/lib/challenges";

export async function GET() {
  const user = await requireUser();
  const individual = await prisma.userChallenge.findFirst({
    where: { userId: user.id, scope: "individual", completedAt: null },
    include: { challenge: true },
    orderBy: { startedAt: "desc" },
  });

  let individualData = null;
  if (individual) {
    const { progress, target } = await computeChallengeProgress(individual.id);
    individualData = {
      id: individual.id,
      title: individual.challenge.title,
      icon: individual.challenge.icon,
      description: individual.challenge.description,
      progress,
      target,
    };
  }

  return NextResponse.json({ individual: individualData });
}
