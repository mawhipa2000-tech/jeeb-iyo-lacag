import { useTranslation } from 'react-i18next';

export default function LanguageToggle() {
  const { i18n } = useTranslation();
  const isSomali = i18n.language === 'so';

  const toggle = () => {
    const next = isSomali ? 'en' : 'so';
    i18n.changeLanguage(next);
    localStorage.setItem('jeeb-lang', next);
  };

  return (
    <button
      onClick={toggle}
      className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
    >
      <span>{isSomali ? '🇸🇴' : '🇬🇧'}</span>
      <span>{isSomali ? 'SO' : 'EN'}</span>
    </button>
  );
}
