export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function dayKey(date) {
  const d = startOfDay(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function startOfWeek(date) {
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  return addDays(d, -diff);
}

export function weekKey(date) {
  const start = startOfWeek(date);
  const jan1 = new Date(start.getFullYear(), 0, 1);
  const days = Math.round((start.getTime() - startOfDay(jan1).getTime()) / 86400000);
  const week = Math.floor(days / 7) + 1;
  return `${start.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function isSameDay(a, b) {
  return dayKey(a) === dayKey(b);
}

// yyyy-mm-dd string for a Date, suitable for a Postgres `date` column (no timezone shift).
export function toDateColumn(date) {
  return dayKey(date);
}
