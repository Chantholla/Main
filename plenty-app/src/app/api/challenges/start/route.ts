import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { startChallenge } from "@/lib/challengeCatalog";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const user = await requireUser();
  const { challengeId, scope, groupId } = await req.json();
  if (!challengeId || (scope !== "individual" && scope !== "group")) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (scope === "group") {
    if (!groupId) {
      return NextResponse.json({ error: "groupId is required for group challenges" }, { status: 400 });
    }
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: user.id } },
    });
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
    }
  }
  const userChallenge = await startChallenge(user.id, challengeId, scope, groupId);
  return NextResponse.json({ userChallenge });
}
