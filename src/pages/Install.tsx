import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Share, Smartphone, CheckCircle2, Chrome, Apple } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function Install() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const isSomali = i18n.language === 'so';

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Detect iOS
    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 pt-6 pb-4">
        <button onClick={() => navigate(-1)} className="rounded-lg p-2 text-foreground hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold text-foreground">
          {isSomali ? 'Ku rakib Taleefankaaga' : 'Install on Your Phone'}
        </h1>
      </header>

      <div className="px-4 space-y-6">
        {/* Hero */}
        <div className="flex flex-col items-center text-center rounded-2xl bg-primary/10 p-8 space-y-4">
          <div className="rounded-2xl bg-primary p-4">
            <Smartphone className="h-10 w-10 text-primary-foreground" />
          </div>
          <h2 className="text-xl font-bold text-foreground">
            {isSomali ? 'Jeeb — App-kaaga Kharashaadka' : 'Jeeb — Your Expense App'}
          </h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            {isSomali
              ? 'Ku rakib Jeeb taleefankaaga si aad ugu isticmaasho sida app caadi ah — wax ka soo degis ah ma u baahna!'
              : 'Install Jeeb on your phone to use it like a native app — no app store download needed!'}
          </p>
        </div>

        {/* Already installed */}
        {isInstalled && (
          <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
            <CheckCircle2 className="h-6 w-6 text-primary shrink-0" />
            <p className="text-sm font-medium text-foreground">
              {isSomali ? 'Jeeb horey ayuu ugu rakibnayd taleefankaaga!' : 'Jeeb is already installed on your device!'}
            </p>
          </div>
        )}

        {/* Install button (Android/Chrome) */}
        {deferredPrompt && !isInstalled && (
          <Button onClick={handleInstall} className="w-full gap-2 py-6 text-base" size="lg">
            <Download className="h-5 w-5" />
            {isSomali ? 'Ku Rakib Hadda' : 'Install Now'}
          </Button>
        )}

        {/* iOS Instructions */}
        {isIOS && !isInstalled && (
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Apple className="h-5 w-5 text-foreground" />
              <h3 className="font-semibold text-foreground">
                {isSomali ? 'Sida loo rakibo iPhone-ka' : 'How to install on iPhone'}
              </h3>
            </div>
            <ol className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">1</span>
                <span>
                  {isSomali
                    ? 'Taabo Safari-ga calaamadda "Share" (sanduuqa leh fallaadha kor u baxaysa)'
                    : 'Tap the Safari "Share" button (box with arrow pointing up)'}
                  <Share className="inline ml-1 h-4 w-4" />
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">2</span>
                <span>
                  {isSomali
                    ? 'Hoos ugu dhaadhac oo taabo "Add to Home Screen"'
                    : 'Scroll down and tap "Add to Home Screen"'}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">3</span>
                <span>
                  {isSomali ? 'Taabo "Add" si aad u dhammaystirto' : 'Tap "Add" to confirm'}
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Generic instructions when no prompt available */}
        {!deferredPrompt && !isIOS && !isInstalled && (
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Chrome className="h-5 w-5 text-foreground" />
              <h3 className="font-semibold text-foreground">
                {isSomali ? 'Sida loo rakibo' : 'How to install'}
              </h3>
            </div>
            <ol className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">1</span>
                <span>
                  {isSomali
                    ? 'Fur bogga browserkaaga Chrome ama Edge'
                    : 'Open this page in Chrome or Edge browser'}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">2</span>
                <span>
                  {isSomali
                    ? 'Taabo menu-ga (saddexda dhibcood) oo dooro "Install app" ama "Add to Home Screen"'
                    : 'Tap the menu (three dots) and select "Install app" or "Add to Home Screen"'}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">3</span>
                <span>
                  {isSomali ? 'Xaqiiji rakibidda' : 'Confirm the installation'}
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Features */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            {isSomali ? 'Waxa aad heli doonto' : 'What you get'}
          </h3>
          {[
            { icon: '⚡', en: 'Fast loading — works offline too', so: 'Dhakhso u furitaan — offline-na waa shaqeysaa' },
            { icon: '📱', en: 'Full-screen app experience', so: 'Khibrad app buuxda oo shaashadda oo dhan' },
            { icon: '🔔', en: 'Home screen icon — one tap access', so: 'Calaamad shaashadda — hal taabo ku fur' },
          ].map((f, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <span className="text-lg">{f.icon}</span>
              <span className="text-sm text-foreground">{isSomali ? f.so : f.en}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
