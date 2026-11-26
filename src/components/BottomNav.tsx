import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, ArrowDownCircle, ArrowUpCircle, BarChart3, HandCoins, Settings } from 'lucide-react';

const navItems = [
  { key: 'dashboard', icon: Home, path: '/' },
  { key: 'expenses', icon: ArrowDownCircle, path: '/expenses' },
  { key: 'income', icon: ArrowUpCircle, path: '/income' },
  { key: 'debts', icon: HandCoins, path: '/debts' },
  { key: 'reports', icon: BarChart3, path: '/reports' },
  { key: 'settings', icon: Settings, path: '/settings' },
] as const;

export default function BottomNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card safe-bottom">
      <div className="mx-auto flex max-w-lg items-center justify-around py-2">
        {navItems.map(({ key, icon: Icon, path }) => {
          const active = location.pathname === path;
          return (
            <button
              key={key}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] transition-colors ${
                active
                  ? 'text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-primary' : ''}`} />
              <span>{t(key)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
