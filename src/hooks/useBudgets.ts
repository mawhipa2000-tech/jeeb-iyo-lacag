import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { effectiveLimits, recentMonthKeys, type Limits } from '@/lib/budget';

export const HISTORY_MONTHS = 12;

export function useBudgets() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['budgets-all', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [def, months] = await Promise.all([
        supabase.from('budgets').select('*').eq('user_id', user!.id).maybeSingle(),
        supabase.from('budget_months').select('*').eq('user_id', user!.id),
      ]);
      if (def.error) throw def.error;
      if (months.error) throw months.error;
      return { defaults: def.data, months: months.data ?? [] };
    },
  });

  const limitsFor = (monthKey: string): Limits => {
    const row = query.data?.months.find((m) => m.month === monthKey);
    // Past months never inherit today's default — history reflects only limits saved for that month.
    const isPast = monthKey < recentMonthKeys(1)[0];
    return effectiveLimits(row, isPast ? null : query.data?.defaults);
  };

  /** Save limits for a month. Saving the current month also updates the default for future months. */
  const saveMonth = async (monthKey: string, limits: Limits) => {
    if (!user) throw new Error('no user');
    const { error } = await supabase
      .from('budget_months')
      .upsert({ user_id: user.id, month: monthKey, ...limits }, { onConflict: 'user_id,month' });
    if (error) throw error;
    if (monthKey === recentMonthKeys(1)[0]) {
      const r = await supabase.from('budgets').upsert({ user_id: user.id, ...limits });
      if (r.error) throw r.error;
    }
    await qc.invalidateQueries({ queryKey: ['budgets-all', user.id] });
  };

  return { ...query, limitsFor, saveMonth };
}
