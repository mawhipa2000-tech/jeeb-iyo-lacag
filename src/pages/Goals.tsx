import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, PiggyBank, Plus, Trash2, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { recentMonthKeys } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';
import { useAutoSavings } from '@/hooks/useAutoSavings';
import { cn } from '@/lib/utils';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function Goals() {
  const { i18n } = useTranslation();
  const so = i18n.language === 'so';
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const thisMonth = recentMonthKeys(1)[0];

  const { data, isLoading } = useQuery({
    queryKey: ['goals', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [g, s] = await Promise.all([
        supabase.from('savings_goals').select('*').eq('user_id', user!.id).order('created_at'),
        supabase.from('goal_savings').select('*').eq('user_id', user!.id).order('month', { ascending: false }),
      ]);
      if (g.error) throw g.error;
      if (s.error) throw s.error;
      return { goals: g.data, savings: s.data };
    },
  });
  const { months: auto, total: autoTotal } = useAutoSavings();

  const refresh = () => qc.invalidateQueries({ queryKey: ['goals', user?.id] });

  const [goalDlg, setGoalDlg] = useState<{ id?: string; name: string; target: string } | null>(null);
  const [saveDlg, setSaveDlg] = useState<{ goalId: string; month: string; amount: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const monthLabel = (k: string) => {
    const [y, m] = k.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(so ? 'so-SO' : 'en-US', { month: 'long', year: 'numeric' });
  };

  const run = async (fn: () => Promise<{ error: unknown }>, done: () => void) => {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) return toast.error(so ? 'Khalad' : 'Failed to save');
    toast.success(so ? 'Waa la kaydiyay' : 'Saved');
    done();
    refresh();
  };

  const saveGoal = () => {
    if (!goalDlg || !goalDlg.name.trim() || !(Number(goalDlg.target) > 0)) {
      return toast.error(so ? 'Geli magac iyo hadaf' : 'Enter a name and a target above 0');
    }
    const row = { name: goalDlg.name.trim(), target_amount: Number(goalDlg.target) };
    run(
      async () => goalDlg.id
        ? await supabase.from('savings_goals').update(row).eq('id', goalDlg.id)
        : await supabase.from('savings_goals').insert({ ...row, user_id: user!.id }),
      () => setGoalDlg(null),
    );
  };

  const saveAmount = () => {
    if (!saveDlg) return;
    const month = `${saveDlg.month}-01`;
    run(
      async () => await supabase.from('goal_savings').upsert(
        { user_id: user!.id, goal_id: saveDlg.goalId, month, amount: Number(saveDlg.amount) || 0 },
        { onConflict: 'goal_id,month' },
      ),
      () => setSaveDlg(null),
    );
  };

  const deleteGoal = (id: string) => {
    if (!confirm(so ? 'Tirtir hadafkan?' : 'Delete this goal?')) return;
    run(async () => await supabase.from('savings_goals').delete().eq('id', id), () => {});
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-2 px-4 pt-6 pb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <PiggyBank className="h-5 w-5 text-primary" />
        <h1 className="flex-1 text-xl font-bold text-foreground">{so ? 'Hadafyada' : 'Goals'}</h1>
        <Button size="sm" className="gap-1" onClick={() => setGoalDlg({ name: '', target: '' })}>
          <Plus className="h-4 w-4" /> {so ? 'Hadaf cusub' : 'New goal'}
        </Button>
      </header>

      <div className="mx-4 mb-4 rounded-xl border border-primary/30 bg-card p-4">
        <p className="text-xs text-muted-foreground">{so ? 'Akoonka kaydka (si toos ah)' : 'Savings account (automatic)'}</p>
        <p className={cn('text-2xl font-bold', autoTotal < 0 ? 'text-destructive' : 'text-success')}>{formatCurrency(autoTotal)}</p>
        <p className="mb-2 text-xs text-muted-foreground">{so ? 'Dakhli ka jar kharash, bil kasta' : 'Income minus spending, every month'}</p>
        {auto.length === 0 ? (
          <p className="text-xs text-muted-foreground">{so ? 'Wali xog ma jirto' : 'No income or expenses yet'}</p>
        ) : (
          <ul className="space-y-1 border-t border-border pt-2">
            {auto.slice(0, 12).map((m) => (
              <li key={m.month} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{monthLabel(m.month)}</span>
                <span className="text-muted-foreground">+{formatCurrency(m.income)} / −{formatCurrency(m.spending)}</span>
                <span className={cn('font-semibold', m.saved < 0 ? 'text-destructive' : 'text-success')}>{formatCurrency(m.saved)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : !data?.goals.length ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
          {so ? 'Wali hadaf ma jiro. Ku dar mid si aad u bilowdo kaydinta.' : 'No goals yet. Add one to start tracking your savings.'}
        </p>
      ) : (
        <div className="space-y-3 px-4">
          {data.goals.map((g) => {
            // Goals use the same automatic monthly totals as the Savings account card.
            const saved = Math.max(autoTotal, 0);
            const target = Number(g.target_amount);
            const pct = target > 0 ? Math.min((saved / target) * 100, 100) : 0;
            const thisSaved = auto.find((m) => m.month === thisMonth)?.saved ?? 0;
            return (
              <div key={g.id} className="rounded-xl border border-border bg-card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-semibold text-foreground">{g.name}</p>
                  <div className="flex">
                    <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => setGoalDlg({ id: g.id, name: g.name, target: String(target) })}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => deleteGoal(g.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">{Math.round(pct)}%{pct >= 100 && (so ? ' · La gaaray!' : ' · Reached!')}</span>
                  <span className="font-medium text-foreground">{formatCurrency(saved)} / {formatCurrency(target)}</span>
                </div>
                <Progress value={pct} className="h-2 [&>div]:bg-success" />
                <p className="mt-2 text-xs text-muted-foreground">
                  {so ? 'Bishan' : 'This month'}: <span className={cn('font-medium', thisSaved < 0 ? 'text-destructive' : 'text-success')}>{formatCurrency(thisSaved)}</span>
                  {' · '}{so ? 'Si toos ah' : 'Automatic'}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!goalDlg} onOpenChange={(o) => !o && setGoalDlg(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{goalDlg?.id ? (so ? 'Wax ka beddel hadafka' : 'Edit goal') : (so ? 'Hadaf cusub' : 'New goal')}</DialogTitle></DialogHeader>
          {goalDlg && (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="g-name">{so ? 'Magaca' : 'Name'}</Label>
                <Input id="g-name" value={goalDlg.name} onChange={(e) => setGoalDlg({ ...goalDlg, name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="g-target">{so ? 'Hadafka ($)' : 'Target ($)'}</Label>
                <Input id="g-target" type="number" inputMode="decimal" min="0" value={goalDlg.target} onChange={(e) => setGoalDlg({ ...goalDlg, target: e.target.value })} />
              </div>
              <Button onClick={saveGoal} disabled={busy} className="w-full">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{so ? 'Kaydi' : 'Save'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!saveDlg} onOpenChange={(o) => !o && setSaveDlg(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{so ? 'Kaydka bishii' : 'Monthly savings'}</DialogTitle></DialogHeader>
          {saveDlg && (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="s-month">{so ? 'Bisha' : 'Month'}</Label>
                <Input id="s-month" type="month" max={thisMonth.slice(0, 7)} value={saveDlg.month} onChange={(e) => setSaveDlg({ ...saveDlg, month: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="s-amt">{so ? 'Lacagta la kaydiyay ($)' : 'Amount saved ($)'}</Label>
                <Input id="s-amt" type="number" inputMode="decimal" min="0" value={saveDlg.amount} onChange={(e) => setSaveDlg({ ...saveDlg, amount: e.target.value })} />
              </div>
              <Button onClick={saveAmount} disabled={busy || !saveDlg.month} className="w-full">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{so ? 'Kaydi' : 'Save'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
}
