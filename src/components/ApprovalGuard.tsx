import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useApprovalStatus } from '@/hooks/useApprovalStatus';
import { useUserRole } from '@/hooks/useUserRole';

interface ApprovalGuardProps {
  children: React.ReactNode;
}

export default function ApprovalGuard({ children }: ApprovalGuardProps) {
  const { i18n } = useTranslation();
  const { isApproved, isPending, isRejected, isLoading } = useApprovalStatus();
  const { isAdmin, isLoading: roleLoading } = useUserRole();

  if (isLoading || roleLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // Admins always pass
  if (isAdmin || isApproved) return <>{children}</>;

  const so = i18n.language === 'so';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="mb-4 text-5xl">{isRejected ? '🚫' : '⏳'}</div>
      <h1 className="mb-2 text-xl font-bold text-foreground">
        {isRejected
          ? so ? 'Codsigaaga waa la diiday' : 'Account rejected'
          : so ? 'Sug ansixinta admin' : 'Awaiting admin approval'}
      </h1>
      <p className="mb-6 max-w-sm text-muted-foreground">
        {isRejected
          ? so
            ? 'Maamulaha ayaa diiday gelitaankaaga. Fadlan la xiriir admin-ka.'
            : 'An admin has rejected your access. Please contact the administrator.'
          : so
            ? 'Akoonkaaga waa la abuuray. Maamulaha waa inuu ansixiyaa ka hor inta aadan isticmaali karin app-ka.'
            : 'Your account was created. An admin must approve it before you can use the app.'}
      </p>
      <Button variant="outline" onClick={() => supabase.auth.signOut()}>
        {so ? 'Ka bax' : 'Sign out'}
      </Button>
    </div>
  );
}
