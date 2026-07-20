export const TIER_POINTS: Record<string, number> = {
  algemeen: 1,
  zeldzaam: 2,
  seizoensgebonden: 3,
};

export const FIRST_TIME_BONUS = 5;

export function pointsForTier(tier: string): number {
  return TIER_POINTS[tier] ?? 1;
}
