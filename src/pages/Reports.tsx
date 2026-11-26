import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Download, BarChart3 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { generateReportPdf } from '@/lib/generatePdf';
import MonthYearPicker from '@/components/MonthYearPicker';
import { useAutoSavings } from '@/hooks/useAutoSavings';
import { isAfterCurrentMonth, monthBounds } from '@/lib/monthRange';

const PIE_COLORS = ['#2a9d8f', '#e76f51', '#264653', '#e9c46a', '#f4a261', '#606c38', '#bc6c25', '#457b9d'];

export default function Reports() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const now = useMemo(() => new Date(), []);
  const [picked, setPicked] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const locale = i18n.language === 'so' ? 'so-SO' : 'en-US';

  const targetDate = useMemo(() => new Date(picked.year, picked.month, 1), [picked]);
  const { start: monthStart, end: monthEnd } = useMemo(
    () => monthBounds(picked.year, picked.month),
    [picked],
  );

  const monthLabel = targetDate.toLocaleDateString(locale, {
    month: 'long', year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    setPicked((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      if (isAfterCurrentMonth(d.getFullYear(), d.getMonth(), now)) return prev;
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const atCurrentMonth = picked.year === now.getFullYear() && picked.month === now.getMonth();

  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses-report', user?.id, monthStart],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', user!.id)
        .gte('date', monthStart)
        .lt('date', monthEnd)
        .order('date');
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: incomeList = [] } = useQuery({
    queryKey: ['income-report', user?.id, monthStart],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('income')
        .select('*')
        .eq('user_id', user!.id)
        .gte('date', monthStart)
        .lt('date', monthEnd)
        .order('date');
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: debts = [] } = useQuery({
    queryKey: ['debts-report', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', user!.id)
        .order('is_paid', { ascending: true })
        .order('due_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const unpaidDebts = debts.filter((d) => !d.is_paid);
  const totalUnpaidDebts = unpaidDebts.reduce((s, d) => s + Number(d.amount), 0);
  const totalPaidDebts = debts.filter((d) => d.is_paid).reduce((s, d) => s + Number(d.amount), 0);
  const today = new Date(new Date().toDateString());

  // Same monthly totals as the Goals page
  const { months: autoMonths, total: savingsTotal } = useAutoSavings();
  const pickedMonth = autoMonths.find((m) => m.month === monthStart.slice(0, 7) + '-01');
  const totalIncome = pickedMonth?.income ?? 0;
  const totalExpenses = pickedMonth?.spending ?? 0;
  const balance = pickedMonth?.saved ?? 0;

  // Category breakdown for pie chart
  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount);
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name: t(name), rawName: name, value }))
      .sort((a, b) => b.value - a.value);
  }, [expenses, t]);

  // Daily spending bar chart
  const dailyData = useMemo(() => {
    const map: Record<string, { income: number; expense: number }> = {};
    expenses.forEach((e) => {
      const day = e.date.split('-')[2];
      if (!map[day]) map[day] = { income: 0, expense: 0 };
      map[day].expense += Number(e.amount);
    });
    incomeList.forEach((i) => {
      const day = i.date.split('-')[2];
      if (!map[day]) map[day] = { income: 0, expense: 0 };
      map[day].income += Number(i.amount);
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, vals]) => ({ day, ...vals }));
  }, [expenses, incomeList]);

  const hasData = expenses.length > 0 || incomeList.length > 0 || debts.length > 0;

  const handleExportPdf = () => {
    generateReportPdf({
      monthLabel,
      totalIncome,
      totalExpenses,
      balance,
      savingsTotal,
      categoryData,
      expenses,
      incomeList,
      t,
    });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 pt-6 pb-4">
        <h1 className="text-xl font-bold text-foreground">{t('reports')}</h1>
        {hasData && (
          <Button size="sm" variant="outline" onClick={handleExportPdf} className="gap-1">
            <Download className="h-4 w-4" /> PDF
          </Button>
        )}
      </header>

      {/* Month & year selector */}
      <div className="flex flex-wrap items-center justify-center gap-2 px-4 pb-4">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label={t('previousMonth')}
          className="rounded-lg p-2 text-foreground hover:bg-muted"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <MonthYearPicker
          year={picked.year}
          month={picked.month}
          locale={locale}
          onChange={(year, month) => setPicked({ year, month })}
        />
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          disabled={atCurrentMonth}
          aria-label={t('nextMonth')}
          className="rounded-lg p-2 text-foreground hover:bg-muted disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {!hasData ? (
        <div className="mx-4 flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <BarChart3 className="mb-3 h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t('noTransactions')}</p>
        </div>
      ) : (
        <div className="space-y-6 px-4">
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-border bg-card p-3 text-center">
              <p className="text-xs text-muted-foreground">{t('monthlyIncome')}</p>
              <p className="mt-1 text-lg font-bold text-success">${totalIncome.toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3 text-center">
              <p className="text-xs text-muted-foreground">{t('monthlyExpenses')}</p>
              <p className="mt-1 text-lg font-bold text-destructive">${totalExpenses.toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3 text-center">
              <p className="text-xs text-muted-foreground">{t('balance')}</p>
              <p className={`mt-1 text-lg font-bold ${balance >= 0 ? 'text-success' : 'text-destructive'}`}>
                ${balance.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">{i18n.language === 'so' ? 'Wadarta kaydka (Hadafyada)' : 'Total savings (Goals)'}</p>
            <p className={`text-lg font-bold ${savingsTotal >= 0 ? 'text-success' : 'text-destructive'}`}>{savingsTotal < 0 ? '-' : ''}${Math.abs(savingsTotal).toFixed(2)}</p>
          </div>

          {/* Daily bar chart */}
          {dailyData.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                {i18n.language === 'so' ? 'Maalinlaha' : 'Daily Overview'}
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dailyData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="income" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Category pie chart */}
          {categoryData.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                {i18n.language === 'so' ? 'Qaybaha Kharashaadka' : 'Expense Categories'}
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => `$${value.toFixed(2)}`}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Debts owed to you */}
          {debts.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">{t('debtsReport')}</h3>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-muted/40 p-2 text-center">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('unpaid')}</p>
                  <p className="mt-0.5 text-base font-bold text-primary">${totalUnpaidDebts.toFixed(2)}</p>
                  <p className="text-[10px] text-muted-foreground">{unpaidDebts.length}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-2 text-center">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('paid')}</p>
                  <p className="mt-0.5 text-base font-bold text-success">${totalPaidDebts.toFixed(2)}</p>
                  <p className="text-[10px] text-muted-foreground">{debts.length - unpaidDebts.length}</p>
                </div>
              </div>
              <ul className="space-y-1.5">
                {unpaidDebts.slice(0, 8).map((d) => {
                  const overdue = d.due_date && new Date(d.due_date) < today;
                  return (
                    <li key={d.id} className="flex items-center justify-between text-sm">
                      <div className="min-w-0 flex-1 truncate">
                        <span className="font-medium text-foreground">{d.debtor_name}</span>
                        {d.due_date && (
                          <span className={`ml-2 text-xs ${overdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                            {d.due_date}{overdue ? ` • ${t('overdue')}` : ''}
                          </span>
                        )}
                      </div>
                      <span className="font-semibold text-primary">${Number(d.amount).toFixed(2)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      <BottomNav />
    </div>
  );
}
