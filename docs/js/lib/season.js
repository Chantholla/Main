export function isInSeason(startMonth, endMonth, now = new Date()) {
  const month = now.getMonth() + 1;
  if (startMonth <= endMonth) {
    return month >= startMonth && month <= endMonth;
  }
  return month >= startMonth || month <= endMonth;
}
