import { useTranslation } from 'react-i18next';
import { TrendingUp, TrendingDown, Wallet, Plus, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { formatCurrency, type Currency } from '@/lib/currency';
import { useNavigate } from 'react-router-dom';
import StatCard from '@/components/StatCard';
import LanguageToggle from '@/components/LanguageToggle';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import QuickMemo from '@/components/QuickMemo';
import BudgetSection from '@/components/BudgetSection';

export default function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  const monthStart = startOfMonth.toISOString().split('T')[0];

  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses', user?.id, monthStart],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .gte('date', monthStart)
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: incomeList = [] } = useQuery({
    queryKey: ['income', user?.id, monthStart],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('income')
        .select('*')
        .gte('date', monthStart)
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const totalIncome = incomeList.reduce((s, i) => s + Number(i.amount), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const balance = totalIncome - totalExpenses;

  const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  // Combine and sort recent transactions
  const recent = [
    ...expenses.map((e) => ({ ...e, type: 'expense' as const })),
    ...incomeList.map((i) => ({ ...i, type: 'income' as const })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 pt-6 pb-2">
        <div>
          <p className="text-sm text-muted-foreground">{t('welcome')} 👋</p>
          <h1 className="text-xl font-bold text-foreground">{t('appName')} {t('tagline')}</h1>
        </div>
        <LanguageToggle />
      </header>

      <div className="grid grid-cols-1 gap-3 px-4 mt-4 sm:grid-cols-3">
        <StatCard label={t('monthlyIncome')} value={fmt(totalIncome)} icon={TrendingUp} variant="income" />
        <StatCard label={t('monthlyExpenses')} value={fmt(totalExpenses)} icon={TrendingDown} variant="expense" />
        <StatCard label={t('balance')} value={fmt(balance)} icon={Wallet} variant="balance" />
      </div>

      <div className="mt-6 px-4">
        <div className="flex gap-3">
          <Button onClick={() => navigate('/expenses/add')} className="flex-1 gap-2" size="lg">
            <Plus className="h-4 w-4" /> {t('addExpense')}
          </Button>
          <Button onClick={() => navigate('/income/add')} variant="outline" className="flex-1 gap-2 border-success text-success hover:bg-success/10" size="lg">
            <Plus className="h-4 w-4" /> {t('addIncome')}
          </Button>
        </div>
      </div>

      <div className="mt-6 px-4">
        <h2 className="mb-3 text-base font-semibold text-foreground">{t('recentTransactions')}</h2>
        {recent.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">{t('noTransactions')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recent.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className={`rounded-lg p-2 ${tx.type === 'expense' ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'}`}>
                    {tx.type === 'expense' ? <ArrowDownCircle className="h-4 w-4" /> : <ArrowUpCircle className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{t(tx.category)}</p>
                    <p className="text-xs text-muted-foreground">{tx.date}</p>
                  </div>
                </div>
                <span className={`text-sm font-semibold ${tx.type === 'expense' ? 'text-destructive' : 'text-success'}`}>
                  {tx.type === 'expense' ? '-' : '+'}{formatCurrency(Number(tx.amount), (tx.currency as Currency) || 'USD')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 px-4">
        <BudgetSection totalIncome={totalIncome} totalExpenses={totalExpenses} />
      </div>

      <div className="mt-6 px-4">
        <QuickMemo />
      </div>

      <BottomNav />
    </div>
  );
}
