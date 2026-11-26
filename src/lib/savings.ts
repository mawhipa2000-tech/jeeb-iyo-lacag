export type MonthSavings = { month: string; income: number; spending: number; saved: number };

/** Group income and expense rows by month (YYYY-MM-01); saved = income − spending. Newest first. */
export function monthlySavings(
  income: { amount: number; date: string }[],
  expenses: { amount: number; date: string }[],
): MonthSavings[] {
  const map: Record<string, MonthSavings> = {};
  const get = (date: string) => {
    const k = `${date.slice(0, 7)}-01`;
    return (map[k] ??= { month: k, income: 0, spending: 0, saved: 0 });
  };
  income.forEach((r) => (get(r.date).income += Number(r.amount)));
  expenses.forEach((r) => (get(r.date).spending += Number(r.amount)));
  return Object.values(map)
    .map((m) => ({ ...m, saved: m.income - m.spending }))
    .sort((a, b) => b.month.localeCompare(a.month));
}
