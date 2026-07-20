import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  const meals = await prisma.personalMeal.findMany({
    where: { userId: user.id },
    include: { items: { include: { product: true } } },
  });
  return NextResponse.json({ meals });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  const { name, productIds } = await req.json();
  if (!name || !Array.isArray(productIds) || productIds.length === 0) {
    return NextResponse.json({ error: "name and productIds are required" }, { status: 400 });
  }
  const meal = await prisma.personalMeal.create({
    data: {
      userId: user.id,
      name,
      items: { create: productIds.map((productId: string) => ({ productId })) },
    },
    include: { items: { include: { product: true } } },
  });
  return NextResponse.json({ meal });
}
