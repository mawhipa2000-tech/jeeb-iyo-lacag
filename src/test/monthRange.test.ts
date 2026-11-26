import { describe, expect, it } from 'vitest';
import { isAfterCurrentMonth, monthBounds } from '@/lib/monthRange';

describe('monthBounds', () => {
  it('returns the first of the month up to the first of the next month', () => {
    expect(monthBounds(2026, 0)).toEqual({ start: '2026-01-01', end: '2026-02-01' });
    expect(monthBounds(2026, 9)).toEqual({ start: '2026-10-01', end: '2026-11-01' });
  });

  it('rolls December over to the following year', () => {
    expect(monthBounds(2026, 11)).toEqual({ start: '2026-12-01', end: '2027-01-01' });
  });
});

describe('isAfterCurrentMonth', () => {
  const now = new Date(2026, 9, 17); // October 2026

  it('allows the current and past months', () => {
    expect(isAfterCurrentMonth(2026, 9, now)).toBe(false);
    expect(isAfterCurrentMonth(2026, 8, now)).toBe(false);
    expect(isAfterCurrentMonth(2025, 11, now)).toBe(false);
  });

  it('blocks months after the current one', () => {
    expect(isAfterCurrentMonth(2026, 10, now)).toBe(true);
    expect(isAfterCurrentMonth(2027, 0, now)).toBe(true);
  });
});
