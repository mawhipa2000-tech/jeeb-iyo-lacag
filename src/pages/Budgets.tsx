import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Pencil, AlertTriangle, Loader2, Target } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useBudgets, HISTORY_MONTHS } from '@/hooks/useBudgets';
import { budgetStatus, recentMonthKeys } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function Budgets() {
  const { i18n } = useTranslation();
  const so = i18n.language === 'so';
  const navigate = useNavigate();
  const { user } = useAuth();
  const { limitsFor, saveMonth, isLoading } = useBudgets();
  const keys = recentMonthKeys(HISTORY_MONTHS);
  const oldest = keys[keys.length - 1];

  const { data: totals = {} } = useQuery({
    queryKey: ['budget-totals', user?.id, oldest],
    enabled: !!user,
    queryFn: async () => {
      const [ex, inc] = await Promise.all([
        supabase.from('expenses').select('amount,date').eq('user_id', user!.id).gte('date', oldest),
        supabase.from('income').select('amount,date').eq('user_id', user!.id).gte('date', oldest),
      ]);
      if (ex.error) throw ex.error;
      if (inc.error) throw inc.error;
      const out: Record<string, { spent: number; earned: number }> = {};
      const add = (date: string, field: 'spent' | 'earned', amt: number) => {
        const k = `${date.slice(0, 7)}-01`;
        out[k] ??= { spent: 0, earned: 0 };
        out[k][field] += Number(amt);
      };
      ex.data.forEach((r) => add(r.date, 'spent', r.amount));
      inc.data.forEach((r) => add(r.date, 'earned', r.amount));
      return out;
    },
  });

  const [editKey, setEditKey] = useState<string | null>(null);
  const [incomeTarget, setIncomeTarget] = useState('');
  const [spendLimit, setSpendLimit] = useState('');
  const [saving, setSaving] = useState(false);

  const monthLabel = (k: string) => {
    const [y, m] = k.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(so ? 'so-SO' : 'en-US', { month: 'long', year: 'numeric' });
  };

  const openEdit = (k: string) => {
    const l = limitsFor(k);
    setIncomeTarget(l.income_target ? String(l.income_target) : '');
    setSpendLimit(l.spending_limit ? String(l.spending_limit) : '');
    setEditKey(k);
  };

  const save = async () => {
    if (!editKey) return;
    setSaving(true);
    try {
      await saveMonth(editKey, { income_target: Number(incomeTarget) || 0, spending_limit: Number(spendLimit) || 0 });
      toast.success(so ? 'Miisaaniyadda waa la kaydiyay' : 'Budget saved');
      setEditKey(null);
    } catch {
      toast.error(so ? 'Khalad' : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-2 px-4 pt-6 pb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Target className="h-5 w-5 text-primary" />
        <h1 className="text-xl font-bold text-foreground">{so ? 'Miisaaniyadaha' : 'Budgets'}</h1>
      </header>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-3 px-4">
          {keys.map((k, idx) => {
            const l = limitsFor(k);
            const t = totals[k] ?? { spent: 0, earned: 0 };
            const spend = budgetStatus(t.spent, l.spending_limit);
            const inc = budgetStatus(t.earned, l.income_target);
            return (
              <div key={k} className={cn('rounded-xl border bg-card p-4', spend.state === 'over' ? 'border-destructive/50' : 'border-border')}>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{monthLabel(k)}</p>
                    {idx === 0 && <p className="text-xs text-primary">{so ? 'Bishan' : 'This month'}</p>}
                  </div>
                  <Button variant="ghost" size="sm" className="gap-1" onClick={() => openEdit(k)}>
                    <Pencil className="h-3.5 w-3.5" /> {so ? 'Wax ka beddel' : 'Edit'}
                  </Button>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted-foreground">{so ? 'Kharashka' : 'Spending'}</span>
                      <span className={cn('font-medium', spend.state === 'over' ? 'text-destructive' : 'text-foreground')}>
                        {formatCurrency(t.spent)} / {l.spending_limit ? formatCurrency(l.spending_limit) : '—'}
                      </span>
                    </div>
                    {l.spending_limit > 0 && (
                      <Progress value={Math.min(spend.percent, 100)} className={cn('h-2', spend.state === 'over' ? '[&>div]:bg-destructive' : spend.state === 'warning' ? '[&>div]:bg-accent' : '[&>div]:bg-primary')} />
                    )}
                    {spend.state === 'over' && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {so ? `Waa la dhaafay ${formatCurrency(t.spent - l.spending_limit)}` : `Over by ${formatCurrency(t.spent - l.spending_limit)}`}
                      </p>
                    )}
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted-foreground">{so ? 'Dakhliga' : 'Income'}</span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(t.earned)} / {l.income_target ? formatCurrency(l.income_target) : '—'}
                      </span>
                    </div>
                    {l.income_target > 0 && <Progress value={Math.min(inc.percent, 100)} className="h-2 [&>div]:bg-success" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!editKey} onOpenChange={(o) => !o && setEditKey(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editKey && monthLabel(editKey)}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="bm-income">{so ? 'Hadafka dakhliga ($)' : 'Income target ($)'}</Label>
              <Input id="bm-income" type="number" inputMode="decimal" min="0" value={incomeTarget} onChange={(e) => setIncomeTarget(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="bm-spend">{so ? 'Xadka kharashka ($)' : 'Spending limit ($)'}</Label>
              <Input id="bm-spend" type="number" inputMode="decimal" min="0" value={spendLimit} onChange={(e) => setSpendLimit(e.target.value)} />
            </div>
            <Button onClick={save} disabled={saving} className="w-full">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{so ? 'Kaydi' : 'Save'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
}
