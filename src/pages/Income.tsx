import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/BottomNav';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { formatCurrency, type Currency } from '@/lib/currency';

export default function Income() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: incomeList = [], isLoading } = useQuery({
    queryKey: ['income', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('income')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('income').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['income'] });
      toast.success(i18n.language === 'so' ? 'Waa la tirtiray' : 'Deleted');
    },
  });

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 pt-6 pb-4">
        <h1 className="text-xl font-bold text-foreground">{t('income')}</h1>
        <Button size="sm" onClick={() => navigate('/income/add')} className="gap-1">
          <Plus className="h-4 w-4" /> {t('addIncome')}
        </Button>
      </header>

      <div className="space-y-2 px-4">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : incomeList.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">{t('noTransactions')}</p>
          </div>
        ) : (
          incomeList.map((inc) => (
            <div key={inc.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3 animate-fade-in">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-success/10 px-2 py-0.5 text-xs font-medium text-success">{t(inc.category)}</span>
                  <span className="text-xs text-muted-foreground">{inc.date}</span>
                </div>
                {inc.description && <p className="mt-1 truncate text-sm text-foreground">{inc.description}</p>}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-sm font-semibold text-success">+{formatCurrency(Number(inc.amount), (inc.currency as Currency) || 'USD')}</span>
                <button onClick={() => navigate(`/income/edit/${inc.id}`)} className="rounded p-1 text-muted-foreground hover:text-primary">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => deleteMutation.mutate(inc.id)} className="rounded p-1 text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <BottomNav />
    </div>
  );
}
