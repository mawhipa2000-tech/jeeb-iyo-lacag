import { describe, it, expect } from 'vitest';
import { budgetStatus } from '@/lib/budget';

describe('budgetStatus', () => {
  it('is over when spending exceeds the limit', () => {
    expect(budgetStatus(120, 100).state).toBe('over');
  });
  it('is not over exactly at the limit', () => {
    expect(budgetStatus(100, 100).state).toBe('warning');
  });
  it('has no state without a limit', () => {
    expect(budgetStatus(50, 0).state).toBe('none');
  });
});

import { effectiveLimits, recentMonthKeys } from '@/lib/budget';
describe('effectiveLimits', () => {
  it("uses the month's own limits over defaults", () => {
    expect(effectiveLimits({ income_target: 1, spending_limit: 50 }, { income_target: 9, spending_limit: 99 }).spending_limit).toBe(50);
  });
  it('falls back to defaults', () => {
    expect(effectiveLimits(null, { income_target: 9, spending_limit: 99 }).spending_limit).toBe(99);
  });
});
describe('recentMonthKeys', () => {
  it('crosses the year boundary', () => {
    expect(recentMonthKeys(3, new Date(2026, 0, 15))).toEqual(['2026-01-01', '2025-12-01', '2025-11-01']);
  });
});
