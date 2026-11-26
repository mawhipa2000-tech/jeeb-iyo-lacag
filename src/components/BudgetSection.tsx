import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Target, Pencil, AlertTriangle, Loader2, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { useBudgets } from '@/hooks/useBudgets';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { formatCurrency } from '@/lib/currency';
import { budgetStatus, recentMonthKeys } from '@/lib/budget';
import { cn } from '@/lib/utils';

interface Props { totalIncome: number; totalExpenses: number; }

export default function BudgetSection({ totalIncome, totalExpenses }: Props) {
  const { i18n } = useTranslation();
  const so = i18n.language === 'so';
  const navigate = useNavigate();
  const { limitsFor, saveMonth, isLoading } = useBudgets();
  const [editing, setEditing] = useState(false);
  const [incomeTarget, setIncomeTarget] = useState('');
  const [spendLimit, setSpendLimit] = useState('');
  const [saving, setSaving] = useState(false);

  const currentKey = recentMonthKeys(1)[0];
  const { spending_limit: limit, income_target: target } = limitsFor(currentKey);
  const budget = limit > 0 || target > 0;
  const spend = budgetStatus(totalExpenses, limit);
  const inc = budgetStatus(totalIncome, target);

  useEffect(() => {
    if (spend.state === 'over') {
      toast.error(so ? 'Waxaad dhaaftay xadka kharashka bishan!' : "You're over your monthly spending limit!", { id: 'budget-over' });
    }
  }, [spend.state, so]);

  const startEdit = () => {
    setIncomeTarget(target ? String(target) : '');
    setSpendLimit(limit ? String(limit) : '');
    setEditing(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveMonth(currentKey, { income_target: Number(incomeTarget) || 0, spending_limit: Number(spendLimit) || 0 });
      toast.success(so ? 'Miisaaniyadda waa la kaydiyay' : 'Budget saved');
      setEditing(false);
    } catch {
      toast.error(so ? 'Khalad' : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">{so ? 'Miisaaniyadda Bishan' : 'Monthly Budget'}</h3>
        </div>
        {!editing && (
          <div className="flex items-center">
            <Button variant="ghost" size="sm" onClick={startEdit} className="gap-1">
              <Pencil className="h-3.5 w-3.5" /> {budget ? (so ? 'Wax ka beddel' : 'Edit') : (so ? 'Deji' : 'Set')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate('/budgets')} className="gap-0.5">
              {so ? 'Taariikhda' : 'History'} <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="b-income">{so ? 'Hadafka dakhliga ($)' : 'Income target ($)'}</Label>
            <Input id="b-income" type="number" inputMode="decimal" min="0" value={incomeTarget} onChange={(e) => setIncomeTarget(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="b-spend">{so ? 'Xadka kharashka ($)' : 'Spending limit ($)'}</Label>
            <Input id="b-spend" type="number" inputMode="decimal" min="0" value={spendLimit} onChange={(e) => setSpendLimit(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button onClick={save} disabled={saving} className="flex-1">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{so ? 'Kaydi' : 'Save'}
            </Button>
            <Button variant="outline" onClick={() => setEditing(false)} className="flex-1">{so ? 'Jooji' : 'Cancel'}</Button>
          </div>
        </div>
      ) : !budget || (limit <= 0 && target <= 0) ? (
        <p className="text-sm text-muted-foreground">
          {so ? 'Deji xadka kharashka iyo hadafka dakhliga bishii.' : 'Set a monthly spending limit and income target to track progress.'}
        </p>
      ) : (
        <div className="space-y-4">
          {limit > 0 && (
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-muted-foreground">{so ? 'Kharashka' : 'Spending'}</span>
                <span className={cn('font-medium', spend.state === 'over' ? 'text-destructive' : 'text-foreground')}>
                  {formatCurrency(totalExpenses)} / {formatCurrency(limit)}
                </span>
              </div>
              <Progress
                value={Math.min(spend.percent, 100)}
                className={cn('h-2', spend.state === 'over' ? '[&>div]:bg-destructive' : spend.state === 'warning' ? '[&>div]:bg-accent' : '[&>div]:bg-primary')}
              />
              {spend.state === 'over' && (
                <p className="mt-2 flex items-center gap-1 text-xs font-medium text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {so ? `Waxaad dhaaftay ${formatCurrency(totalExpenses - limit)}` : `Over by ${formatCurrency(totalExpenses - limit)}`}
                </p>
              )}
              {spend.state === 'warning' && (
                <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {so ? `${Math.round(spend.percent)}% ayaad isticmaashay` : `${Math.round(spend.percent)}% of your limit used`}
                </p>
              )}
            </div>
          )}
          {target > 0 && (
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-muted-foreground">{so ? 'Dakhliga' : 'Income'}</span>
                <span className="font-medium text-foreground">{formatCurrency(totalIncome)} / {formatCurrency(target)}</span>
              </div>
              <Progress value={Math.min(inc.percent, 100)} className="h-2 [&>div]:bg-success" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
