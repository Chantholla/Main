export const TIER_POINTS = { algemeen: 1, zeldzaam: 2, seizoensgebonden: 3 };
export const FIRST_TIME_BONUS = 5;

export function pointsForTier(tier) {
  return TIER_POINTS[tier] ?? 1;
}
