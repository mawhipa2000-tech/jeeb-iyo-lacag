import { useUserRole } from '@/hooks/useUserRole';
import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface AdminGuardProps {
  children: React.ReactNode;
}

export default function AdminGuard({ children }: AdminGuardProps) {
  const { isAdmin, isLoading } = useUserRole();
  const { i18n } = useTranslation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h1 className="text-xl font-bold text-foreground mb-2">
          {i18n.language === 'so' ? 'Mamnuuc' : 'Access Denied'}
        </h1>
        <p className="text-muted-foreground mb-6">
          {i18n.language === 'so'
            ? 'Admin keliya ayaa geli kara boggan.'
            : 'Only admins can access this page.'}
        </p>
        <a href="/" className="text-primary hover:underline font-medium">
          {i18n.language === 'so' ? 'Ku noqo bogga hore' : 'Go back home'}
        </a>
      </div>
    );
  }

  return <>{children}</>;
}
