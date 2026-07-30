import { isInSeason } from "./season.js";

// logs: [{product_id, logged_for, first_ever}], productMap: Map(id -> product)
export function computeBadgeProgress(criteria, logs, productMap, streak) {
  switch (criteria.type) {
    case "total_logs":
      return { progress: logs.length, target: criteria.target };
    case "unique_products": {
      const set = new Set(logs.map((l) => l.product_id));
      return { progress: set.size, target: criteria.target };
    }
    case "all_categories": {
      const cats = new Set(
        logs.map((l) => productMap.get(l.product_id)?.categorie).filter(Boolean)
      );
      return { progress: cats.size, target: 3 };
    }
    case "category_count": {
      const set = new Set(
        logs
          .filter((l) => productMap.get(l.product_id)?.categorie === criteria.categorie)
          .map((l) => l.product_id)
      );
      return { progress: set.size, target: criteria.target };
    }
    case "in_season_count": {
      const set = new Set();
      for (const l of logs) {
        const p = productMap.get(l.product_id);
        if (!p) continue;
        const loggedFor = new Date(l.logged_for + "T00:00:00");
        if (isInSeason(p.seizoenStartMaand, p.seizoenEindMaand, loggedFor)) set.add(l.product_id);
      }
      return { progress: set.size, target: criteria.target };
    }
    case "unique_subcategories": {
      const set = new Set(
        logs.map((l) => productMap.get(l.product_id)?.subcategorie).filter(Boolean)
      );
      return { progress: set.size, target: criteria.target };
    }
    case "streak":
      return { progress: streak, target: criteria.target };
    default:
      return { progress: 0, target: 1 };
  }
}

// Returns the list of badge keys whose criteria are now met.
export function evaluateEarnedBadges(badgeCatalog, logs, productMap, streak) {
  const earned = [];
  for (const badge of badgeCatalog) {
    const { progress, target } = computeBadgeProgress(badge.criteria, logs, productMap, streak);
    if (progress >= target) earned.push(badge.key);
  }
  return earned;
}
