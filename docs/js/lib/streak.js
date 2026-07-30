import { addDays, dayKey, isSameDay, startOfDay, weekKey } from "./dates.js";

// logs: array of { logged_for: 'YYYY-MM-DD' }. accountCreatedAt: Date.
export function computeStreak(logs, accountCreatedAt, at = new Date()) {
  const accountStart = startOfDay(accountCreatedAt);
  const loggedDays = new Set(logs.map((l) => l.logged_for));

  let streak = 0;
  let day = startOfDay(at);
  const usedFreeDayForWeek = new Set();

  for (let i = 0; i < 3650; i++) {
    if (day < accountStart) break; // days before signup can't count as a miss

    const key = dayKey(day);
    const wk = weekKey(day);

    if (loggedDays.has(key)) {
      streak += 1;
    } else if (isSameDay(day, at)) {
      // today isn't over yet — not logging (yet) doesn't break the streak
    } else if (!usedFreeDayForWeek.has(wk)) {
      usedFreeDayForWeek.add(wk);
    } else {
      break;
    }
    day = addDays(day, -1);
  }

  const freeDayUsedThisWeek = usedFreeDayForWeek.has(weekKey(at));
  return { streak, freeDayUsedThisWeek };
}
