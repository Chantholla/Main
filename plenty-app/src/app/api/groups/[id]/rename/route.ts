import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { renameGroup } from "@/lib/group";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const { name } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Naam is verplicht" }, { status: 400 });
  }
  const group = await renameGroup(user.id, id, name.trim());
  return NextResponse.json({ group });
}
