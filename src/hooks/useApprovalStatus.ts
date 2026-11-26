import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export function useApprovalStatus() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['user_status', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('user_status')
        .select('status')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return (data?.status as ApprovalStatus) ?? 'pending';
    },
    enabled: !!user,
    staleTime: 30_000,
  });

  return {
    status: data ?? null,
    isApproved: data === 'approved',
    isPending: data === 'pending',
    isRejected: data === 'rejected',
    isLoading,
  };
}
