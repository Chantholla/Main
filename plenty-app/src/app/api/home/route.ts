import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getHomeState } from "@/lib/home";

export async function GET() {
  const user = await requireUser();
  const state = await getHomeState(user.id);
  return NextResponse.json(state);
}
