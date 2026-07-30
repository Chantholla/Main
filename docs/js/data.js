let productsPromise = null;
let badgesPromise = null;

export function loadProducts() {
  productsPromise ??= fetch("data/products.json").then((r) => r.json());
  return productsPromise;
}

export function loadBadgeCatalog() {
  badgesPromise ??= fetch("data/badges.json").then((r) => r.json());
  return badgesPromise;
}

export async function loadAll() {
  const [products, badgeCatalog] = await Promise.all([loadProducts(), loadBadgeCatalog()]);
  const productMap = new Map(products.map((p) => [p.id, p]));
  return { products, badgeCatalog, productMap };
}
