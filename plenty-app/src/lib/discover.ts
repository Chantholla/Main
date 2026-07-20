import { prisma } from "@/lib/prisma";
import { isInSeason } from "@/lib/season";

export type DiscoverSort = "az" | "za" | "most" | "least" | "never" | "season";

export async function getDiscoverList(
  userId: string,
  opts: {
    q?: string;
    categorie?: string;
    subcategorie?: string;
    sort?: DiscoverSort;
    favoritesOnly?: boolean;
  }
) {
  const where: Record<string, unknown> = {};
  if (opts.categorie && opts.categorie !== "all") where.categorie = opts.categorie;
  if (opts.subcategorie) where.subcategorie = opts.subcategorie;
  if (opts.q?.trim()) where.naam = { contains: opts.q.trim() };

  const [products, logCounts, favorites] = await Promise.all([
    prisma.product.findMany({ where }),
    prisma.log.groupBy({ by: ["productId"], where: { userId }, _count: { productId: true } }),
    prisma.favorite.findMany({ where: { userId }, select: { productId: true } }),
  ]);

  const countMap = new Map(logCounts.map((l) => [l.productId, l._count.productId]));
  const favSet = new Set(favorites.map((f) => f.productId));

  let list = products.map((p) => ({
    ...p,
    timesLogged: countMap.get(p.id) ?? 0,
    everTried: countMap.has(p.id),
    inSeason: isInSeason(p.seizoenStartMaand, p.seizoenEindMaand),
    isFavorite: favSet.has(p.id),
  }));

  if (opts.favoritesOnly) list = list.filter((p) => p.isFavorite);

  switch (opts.sort) {
    case "za":
      list.sort((a, b) => b.naam.localeCompare(a.naam));
      break;
    case "most":
      list.sort((a, b) => b.timesLogged - a.timesLogged || a.naam.localeCompare(b.naam));
      break;
    case "least":
      list.sort((a, b) => a.timesLogged - b.timesLogged || a.naam.localeCompare(b.naam));
      break;
    case "never":
      list = list.filter((p) => !p.everTried).sort((a, b) => a.naam.localeCompare(b.naam));
      break;
    case "season":
      list = list.filter((p) => p.inSeason).sort((a, b) => a.naam.localeCompare(b.naam));
      break;
    default:
      list.sort((a, b) => a.naam.localeCompare(b.naam));
  }

  return list;
}

export async function getSubcategoriesByCategory() {
  const rows = await prisma.product.findMany({
    select: { categorie: true, subcategorie: true },
    distinct: ["subcategorie"],
    orderBy: { subcategorie: "asc" },
  });
  const byCategory = { fruit: [] as string[], groente: [] as string[], kruid: [] as string[] };
  for (const r of rows) {
    if (r.categorie === "fruit" || r.categorie === "groente" || r.categorie === "kruid") {
      byCategory[r.categorie].push(r.subcategorie);
    }
  }
  return byCategory;
}
