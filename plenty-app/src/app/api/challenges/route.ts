import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getChallengeCatalog } from "@/lib/challengeCatalog";

export async function GET() {
  const user = await requireUser();
  const catalog = await getChallengeCatalog(user.id);
  return NextResponse.json({ catalog });
}
