import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createGroup, getUserGroups } from "@/lib/groups";

export async function GET() {
  const user = await requireUser();
  const groups = await getUserGroups(user.id);
  return NextResponse.json({ groups });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  const { name } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Naam is verplicht" }, { status: 400 });
  }
  const group = await createGroup(user.id, name.trim());
  return NextResponse.json({ group });
}
