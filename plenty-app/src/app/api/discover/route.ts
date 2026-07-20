import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDiscoverList, getSubcategoriesByCategory, type DiscoverSort } from "@/lib/discover";

export async function GET(req: NextRequest) {
  const user = await requireUser();
  const params = req.nextUrl.searchParams;
  const products = await getDiscoverList(user.id, {
    q: params.get("q") ?? undefined,
    categorie: params.get("categorie") ?? undefined,
    subcategorie: params.get("subcategorie") ?? undefined,
    sort: (params.get("sort") as DiscoverSort) ?? "az",
    favoritesOnly: params.get("favoritesOnly") === "true",
  });
  const subcategories = await getSubcategoriesByCategory();
  return NextResponse.json({ products, subcategories });
}
