export function isInSeason(
  startMonth: number,
  endMonth: number,
  now: Date = new Date()
): boolean {
  const month = now.getMonth() + 1;
  if (startMonth <= endMonth) {
    return month >= startMonth && month <= endMonth;
  }
  // range wraps across the year boundary, e.g. start=11, end=3
  return month >= startMonth || month <= endMonth;
}
