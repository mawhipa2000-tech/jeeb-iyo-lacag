export type BudgetState = 'none' | 'ok' | 'warning' | 'over';

/** Percent of limit used (uncapped) and state: warning at >=80%, over when above 100%. */
export function budgetStatus(actual: number, limit: number): { percent: number; state: BudgetState } {
  if (!limit || limit <= 0) return { percent: 0, state: 'none' };
  const percent = (actual / limit) * 100;
  const state: BudgetState = actual > limit ? 'over' : percent >= 80 ? 'warning' : 'ok';
  return { percent, state };
}

export interface Limits { income_target: number; spending_limit: number }

/** A month's own limits win; otherwise fall back to the default limits. */
export function effectiveLimits(monthRow: Limits | null | undefined, defaults: Limits | null | undefined): Limits {
  const src = monthRow ?? defaults;
  return { income_target: Number(src?.income_target || 0), spending_limit: Number(src?.spending_limit || 0) };
}

/** First-of-month ISO keys, newest first, for the `count` months ending at `now`. */
export function recentMonthKeys(count: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
  }
  return keys;
}
