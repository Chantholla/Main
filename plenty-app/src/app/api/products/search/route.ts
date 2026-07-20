import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { searchProducts } from "@/lib/products";

export async function GET(req: NextRequest) {
  await requireUser();
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const products = await searchProducts(q);
  return NextResponse.json({ products });
}
