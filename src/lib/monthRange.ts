export interface MonthBounds {
  start: string;
  end: string;
}

/**
 * Inclusive-exclusive ISO date bounds for a calendar month.
 * Built from the numeric parts so no timezone shift can move the boundary.
 */
export function monthBounds(year: number, month: number): MonthBounds {
  const pad = (n: number) => String(n).padStart(2, '0');
  const start = `${year}-${pad(month + 1)}-01`;
  const endYear = month === 11 ? year + 1 : year;
  const endMonth = month === 11 ? 0 : month + 1;
  return { start, end: `${endYear}-${pad(endMonth + 1)}-01` };
}

/** True when the given month is later than the month `now` falls in. */
export function isAfterCurrentMonth(year: number, month: number, now: Date = new Date()): boolean {
  return year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth());
}
