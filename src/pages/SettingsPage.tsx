import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { LogOut, Globe, Download, ShieldCheck, Target, PiggyBank } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/BottomNav';
import LanguageToggle from '@/components/LanguageToggle';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { isAdmin } = useUserRole();
  const isSo = i18n.language === 'so';

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="px-4 pt-6 pb-4">
        <h1 className="text-xl font-bold text-foreground">{t('settings')}</h1>
      </header>

      <div className="space-y-3 px-4">
        <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <Globe className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">{t('language')}</span>
          </div>
          <LanguageToggle />
        </div>

        <button
          onClick={() => navigate('/budgets')}
          className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-muted transition-colors"
        >
          <Target className="h-5 w-5 text-primary" />
          <div>
            <span className="text-sm font-medium text-foreground block">{isSo ? 'Miisaaniyadaha' : 'Budgets'}</span>
            <span className="text-xs text-muted-foreground">
              {isSo ? 'Xadka bishii iyo taariikhda' : 'Monthly limits and history'}
            </span>
          </div>
        </button>

        <button
          onClick={() => navigate('/goals')}
          className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-muted transition-colors"
        >
          <PiggyBank className="h-5 w-5 text-primary" />
          <div>
            <span className="text-sm font-medium text-foreground block">{isSo ? 'Hadafyada' : 'Goals'}</span>
            <span className="text-xs text-muted-foreground">
              {isSo ? 'Hadafyada kaydinta iyo horumarka' : 'Savings targets and progress'}
            </span>
          </div>
        </button>

        {isAdmin && (
          <button
            onClick={() => navigate('/admin/users')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-muted transition-colors"
          >
            <ShieldCheck className="h-5 w-5 text-primary" />
            <div>
              <span className="text-sm font-medium text-foreground block">
                {isSo ? 'Maaree Isticmaalayaasha' : 'Manage Users'}
              </span>
              <span className="text-xs text-muted-foreground">
                {isSo ? 'Oggolow ama diid isticmaalayaal cusub' : 'Approve or reject new users'}
              </span>
            </div>
          </button>
        )}

        <button
          onClick={() => navigate('/install')}
          className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-muted transition-colors"
        >
          <Download className="h-5 w-5 text-primary" />
          <div>
            <span className="text-sm font-medium text-foreground block">
              {isSo ? 'Ku rakib taleefankaaga' : 'Install on your phone'}
            </span>
            <span className="text-xs text-muted-foreground">
              {isSo ? 'Isticmaal sida app' : 'Use as a native app'}
            </span>
          </div>
        </button>

        <Button variant="destructive" className="w-full gap-2" onClick={handleLogout}>
          <LogOut className="h-4 w-4" /> {t('logout')}
        </Button>
      </div>

      <BottomNav />
    </div>
  );
}
