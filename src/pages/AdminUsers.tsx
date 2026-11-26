import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, X, RotateCcw, Shield, ShieldOff, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface AdminUser {
  id: string;
  email: string;
  created_at: string;
  roles: string[];
  is_admin: boolean;
  status: 'pending' | 'approved' | 'rejected';
  approved_at: string | null;
}

export default function AdminUsers() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user: currentUser } = useAuth();
  const isSo = i18n.language === 'so';
  const [pendingId, setPendingId] = useState<string | null>(null);

  const t = (en: string, so: string) => (isSo ? so : en);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('manage-roles', {
        body: { action: 'list_users' },
      });
      if (error) throw error;
      return data.users as AdminUser[];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: string }) => {
      setPendingId(userId);
      const { error } = await supabase.functions.invoke('manage-roles', {
        body: { action: 'set_status', target_user_id: userId, status },
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      const labels: Record<string, string> = {
        approved: t('User approved', 'Isticmaalaha waa la oggolaaday'),
        rejected: t('User rejected', 'Isticmaalaha waa la diiday'),
        pending: t('Set to pending', 'Loo beddelay sugitaan'),
      };
      toast.success(labels[vars.status] ?? 'Updated');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => setPendingId(null),
  });

  const setRole = useMutation({
    mutationFn: async ({ userId, action }: { userId: string; action: 'assign' | 'remove' }) => {
      setPendingId(userId);
      const { error } = await supabase.functions.invoke('manage-roles', {
        body: { action, target_user_id: userId, role: 'admin' },
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      toast.success(
        vars.action === 'assign'
          ? t('Promoted to admin', 'Loo dallacay admin')
          : t('Admin removed', 'Admin waa la qaaday'),
      );
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => setPendingId(null),
  });

  const statusBadge = (status: AdminUser['status']) => {
    if (status === 'approved')
      return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20">{t('Approved', 'La oggolaaday')}</Badge>;
    if (status === 'rejected')
      return <Badge variant="destructive">{t('Rejected', 'La diiday')}</Badge>;
    return <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/30 hover:bg-amber-500/20">{t('Pending', 'Sugitaan')}</Badge>;
  };

  const pendingCount = data?.filter((u) => u.status === 'pending').length ?? 0;

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/settings')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Users className="h-5 w-5" /> {t('Manage Users', 'Maaree Isticmaalayaasha')}
            </h1>
            <p className="text-xs text-muted-foreground">
              {pendingCount > 0
                ? t(`${pendingCount} awaiting approval`, `${pendingCount} sugaya oggolaansho`)
                : t('All users handled', 'Dhammaan isticmaalayaasha waa la maareeyay')}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-4">
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {(error as Error).message}
          </div>
        )}

        <div className="space-y-3">
          {(() => {
            const adminCount = data?.filter((u) => u.is_admin).length ?? 0;
            return data?.map((u) => {
              const busy = pendingId === u.id;
              const isSelf = currentUser?.id === u.id;
              const isLastAdmin = u.is_admin && adminCount <= 1;
              return (
                <div
                  key={u.id}
                  className="rounded-xl border border-border bg-card p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-foreground truncate">{u.email}</p>
                        {u.is_admin && (
                          <Badge className="bg-primary/15 text-primary border-primary/30 hover:bg-primary/20 gap-1">
                            <Shield className="h-3 w-3" /> Admin
                          </Badge>
                        )}
                        {isSelf && (
                          <Badge variant="outline" className="text-xs">
                            {t('You', 'Adiga')}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t('Joined', 'Ku biiray')}{' '}
                        {new Date(u.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    {statusBadge(u.status)}
                  </div>

                  {isSelf && (
                    <p className="text-xs text-muted-foreground mb-2 italic">
                      {t(
                        'You cannot change your own approval status.',
                        'Ma beddeli kartid xaaladdaada oggolaanshaha.',
                      )}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {u.status !== 'approved' && (
                      <Button
                        size="sm"
                        disabled={busy || isSelf}
                        onClick={() => setStatus.mutate({ userId: u.id, status: 'approved' })}
                        className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        {t('Approve', 'Oggolow')}
                      </Button>
                    )}

                    {u.status !== 'rejected' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busy || isSelf}
                        onClick={() => setStatus.mutate({ userId: u.id, status: 'rejected' })}
                        className="gap-1"
                      >
                        <X className="h-3.5 w-3.5" />
                        {t('Reject', 'Diid')}
                      </Button>
                    )}

                    {u.status !== 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || isSelf}
                        onClick={() => setStatus.mutate({ userId: u.id, status: 'pending' })}
                        className="gap-1"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t('Reset', 'Dib u celi')}
                      </Button>
                    )}

                    {u.is_admin ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || isLastAdmin}
                        onClick={() => setRole.mutate({ userId: u.id, action: 'remove' })}
                        className="gap-1 ml-auto"
                        title={
                          isLastAdmin
                            ? t('Cannot remove the last admin', 'Lama qaadi karo admin-ka ugu dambeeya')
                            : undefined
                        }
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                        {isLastAdmin
                          ? t('Last admin', 'Admin-ka u dambeeya')
                          : t('Remove admin', 'Ka qaad admin')}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => setRole.mutate({ userId: u.id, action: 'assign' })}
                        className="gap-1 ml-auto"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        {t('Make admin', 'U dhig admin')}
                      </Button>
                    )}
                  </div>
                </div>
              );
            });
          })()}

          {data && data.length === 0 && (
            <div className="text-center py-12 text-muted-foreground text-sm">
              {t('No users found', 'Isticmaalayaal lama helin')}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
