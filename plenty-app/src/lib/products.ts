import { prisma } from "@/lib/prisma";
import { addDays, dayKey } from "@/lib/dates";
import { isInSeason } from "@/lib/season";

export const STARTER_PRODUCT_NAMES = [
  "Appel – Elstar",
  "Banaan",
  "Wortel",
  "Tomaat",
  "Komkommer",
  "Spinazie",
  "Ui – Gele ui",
  "Aardappel – Vastkokend",
];

export async function searchProducts(query: string, limit = 20) {
  const q = query.trim();
  if (!q) return [];
  return prisma.product.findMany({
    where: { naam: { contains: q } },
    orderBy: { naam: "asc" },
    take: limit,
  });
}

export async function getQuickAddProducts(userId: string, limit = 8) {
  const since = addDays(new Date(), -30);
  const grouped = await prisma.log.groupBy({
    by: ["productId"],
    where: { userId, loggedFor: { gte: since } },
    _count: { productId: true },
    orderBy: { _count: { productId: "desc" } },
    take: limit,
  });

  if (grouped.length >= limit) {
    const products = await prisma.product.findMany({
      where: { id: { in: grouped.map((g) => g.productId) } },
    });
    const order = new Map(grouped.map((g, i) => [g.productId, i]));
    return products.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  }

  // Not enough personal history yet: fill remaining slots with the starter list.
  const existingIds = new Set(grouped.map((g) => g.productId));
  const starters = await prisma.product.findMany({
    where: { naam: { in: STARTER_PRODUCT_NAMES } },
  });
  const fromHistory = await prisma.product.findMany({
    where: { id: { in: grouped.map((g) => g.productId) } },
  });
  const order = new Map(grouped.map((g, i) => [g.productId, i]));
  fromHistory.sort((a, b) => order.get(a.id)! - order.get(b.id)!);

  const combined = [...fromHistory];
  for (const s of starters) {
    if (combined.length >= limit) break;
    if (!existingIds.has(s.id) && !combined.find((c) => c.id === s.id)) {
      combined.push(s);
    }
  }
  return combined.slice(0, limit);
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

// Never-logged products, rotated deterministically per calendar day so the
// row nudges people toward different suggestions without being random on every load.
export async function getTryNewProducts(userId: string, limit = 6, at: Date = new Date()) {
  const logged = await prisma.log.findMany({
    where: { userId },
    select: { productId: true },
    distinct: ["productId"],
  });
  const loggedIds = new Set(logged.map((l) => l.productId));

  const all = await prisma.product.findMany({
    where: { id: { notIn: Array.from(loggedIds) } },
    orderBy: { naam: "asc" },
  });
  if (all.length === 0) return [];

  const inSeason = all.filter((p) => isInSeason(p.seizoenStartMaand, p.seizoenEindMaand, at));
  const rest = all.filter((p) => !isInSeason(p.seizoenStartMaand, p.seizoenEindMaand, at));
  const ordered = [...inSeason, ...rest];

  const offset = hashString(dayKey(at)) % ordered.length;
  const rotated = [...ordered.slice(offset), ...ordered.slice(0, offset)];
  return rotated.slice(0, limit);
}
