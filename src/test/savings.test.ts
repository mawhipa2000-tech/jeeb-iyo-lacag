import { describe, it, expect } from 'vitest';
import { monthlySavings } from '@/lib/savings';

describe('monthlySavings', () => {
  it('saved equals income minus spending per month', () => {
    const r = monthlySavings(
      [{ amount: 1000, date: '2026-10-03' }, { amount: 200, date: '2026-09-10' }],
      [{ amount: 300, date: '2026-10-15' }, { amount: 500, date: '2026-09-01' }],
    );
    expect(r[0]).toEqual({ month: '2026-10-01', income: 1000, spending: 300, saved: 700 });
    expect(r[1].saved).toBe(-300);
  });
});
