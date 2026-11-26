import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useUserRole() {
  const { user } = useAuth();

  const { data: roles, isLoading } = useQuery({
    queryKey: ['user-roles', user?.id],
    queryFn: async () => {
      if (!user) return [] as string[];
      const { data } = await (supabase.from('user_roles' as any) as any)
        .select('role')
        .eq('user_id', user.id);
      return ((data as Array<{ role: string }> | null) ?? []).map((r) => r.role);
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const isAdmin = (roles ?? []).includes('admin');

  return {
    role: isAdmin ? 'admin' : (roles?.[0] ?? 'user'),
    isAdmin,
    isLoading,
  };
}
