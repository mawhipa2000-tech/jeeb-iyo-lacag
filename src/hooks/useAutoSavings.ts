import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { monthlySavings } from '@/lib/savings';

/** Monthly income/spending/saved totals shared by Goals and Reports so both always match. */
export function useAutoSavings() {
  const { user } = useAuth();
  const { data: months = [], ...rest } = useQuery({
    queryKey: ['auto-savings', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [inc, ex] = await Promise.all([
        supabase.from('income').select('amount,date').eq('user_id', user!.id),
        supabase.from('expenses').select('amount,date').eq('user_id', user!.id),
      ]);
      if (inc.error) throw inc.error;
      if (ex.error) throw ex.error;
      return monthlySavings(inc.data, ex.data);
    },
  });
  const total = months.reduce((a, m) => a + m.saved, 0);
  return { months, total, ...rest };
}
