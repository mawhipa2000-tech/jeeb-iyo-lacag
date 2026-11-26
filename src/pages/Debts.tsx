import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, Check, Undo2, HandCoins, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BottomNav from '@/components/BottomNav';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/currency';

export default function Debts() {
  const { t, i18n } = useTranslation();
  const so = i18n.language === 'so';
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [debtorName, setDebtorName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setDebtorName(''); setAmount(''); setDueDate(''); setDescription('');
  };
  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };
  const openEdit = (d: any) => {
    setEditingId(d.id);
    setDebtorName(d.debtor_name);
    setAmount(String(d.amount));
    setDueDate(d.due_date ?? '');
    setDescription(d.description ?? '');
    setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); resetForm(); };

  const { data: debts = [], isLoading } = useQuery({
    queryKey: ['debts', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', user!.id)
        .order('is_paid', { ascending: true })
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        debtor_name: debtorName.trim(),
        amount: Number(amount),
        description: description.trim() || null,
        due_date: dueDate || null,
      };
      if (editingId) {
        const { error } = await supabase.from('debts').update(payload).eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('debts').insert({ ...payload, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      closeForm();
      toast.success(so ? 'Waa la kaydiyey' : 'Saved');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const togglePaid = useMutation({
    mutationFn: async (d: { id: string; is_paid: boolean }) => {
      const { error } = await supabase
        .from('debts')
        .update({ is_paid: !d.is_paid, paid_at: !d.is_paid ? new Date().toISOString() : null })
        .eq('id', d.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['debts'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('debts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      toast.success(so ? 'Waa la tirtiray' : 'Deleted');
    },
  });

  const unpaid = debts.filter((d) => !d.is_paid);
  const paid = debts.filter((d) => d.is_paid);
  const totalUnpaid = unpaid.reduce((s, d) => s + Number(d.amount), 0);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 pt-6 pb-4">
        <h1 className="text-xl font-bold text-foreground">{t('debts')}</h1>
        <Button size="sm" onClick={() => (showForm ? closeForm() : openCreate())} className="gap-1">
          <Plus className="h-4 w-4" /> {t('addDebt')}
        </Button>
      </header>

      <div className="space-y-4 px-4">
        {/* Total owed card */}
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('totalOwedToYou')}</p>
          <p className="mt-1 text-2xl font-bold text-primary">{formatCurrency(totalUnpaid)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {unpaid.length} {so ? 'qof' : 'people'}
          </p>
        </div>

        {/* Add / edit form */}
        {showForm && (
          <form
            onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }}
            className="space-y-3 rounded-xl border border-border bg-card p-4 animate-fade-in"
          >
            <h2 className="text-sm font-semibold text-foreground">
              {editingId ? (so ? 'Wax ka beddel daynta' : 'Edit Debt') : t('addDebt')}
            </h2>
            <div>
              <Label htmlFor="debtorName">{t('debtorName')}</Label>
              <Input id="debtorName" value={debtorName} onChange={(e) => setDebtorName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="amount">{t('amount')}</Label>
                <Input id="amount" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="dueDate">{t('dueDate')}</Label>
                <Input id="dueDate" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="desc">{t('description')}</Label>
              <Input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" disabled={saveMutation.isPending}>{t('save')}</Button>
              <Button type="button" variant="outline" onClick={closeForm}>{t('cancel')}</Button>
            </div>
          </form>
        )}

        {/* Lists */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : debts.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
            <HandCoins className="mb-3 h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t('noDebts')}</p>
          </div>
        ) : (
          <>
            {unpaid.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('unpaid')}</h2>
                {unpaid.map((d) => (
                  <DebtRow key={d.id} d={d} onToggle={() => togglePaid.mutate(d)} onEdit={() => openEdit(d)} onDelete={() => deleteMutation.mutate(d.id)} />
                ))}
              </section>
            )}
            {paid.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('paid')}</h2>
                {paid.map((d) => (
                  <DebtRow key={d.id} d={d} onToggle={() => togglePaid.mutate(d)} onEdit={() => openEdit(d)} onDelete={() => deleteMutation.mutate(d.id)} />
                ))}
              </section>
            )}
          </>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

function DebtRow({ d, onToggle, onEdit, onDelete }: { d: any; onToggle: () => void; onEdit: () => void; onDelete: () => void }) {
  const { t } = useTranslation();
  const overdue = !d.is_paid && d.due_date && new Date(d.due_date) < new Date(new Date().toDateString());
  return (
    <div className={`flex items-center justify-between rounded-xl border bg-card p-3 animate-fade-in ${d.is_paid ? 'border-border opacity-60' : overdue ? 'border-destructive/40' : 'border-border'}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={`text-sm font-semibold ${d.is_paid ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
            {d.debtor_name}
          </span>
          {overdue && (
            <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-[10px] font-medium text-destructive">
              {t('overdue')}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          {d.due_date && <span>{t('due')}: {d.due_date}</span>}
          {d.description && <span className="truncate">• {d.description}</span>}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <span className={`text-sm font-semibold ${d.is_paid ? 'text-muted-foreground line-through' : 'text-primary'}`}>
          {formatCurrency(Number(d.amount))}
        </span>
        <button
          onClick={onToggle}
          title={d.is_paid ? 'Mark unpaid' : 'Mark paid'}
          className={`rounded p-1 ${d.is_paid ? 'text-muted-foreground hover:text-foreground' : 'text-success hover:opacity-80'}`}
        >
          {d.is_paid ? <Undo2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
        </button>
        <button onClick={onEdit} title="Edit" className="rounded p-1 text-muted-foreground hover:text-primary">
          <Pencil className="h-4 w-4" />
        </button>
        <button onClick={onDelete} className="rounded p-1 text-muted-foreground hover:text-destructive">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
