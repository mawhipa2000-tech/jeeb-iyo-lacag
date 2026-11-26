import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import LanguageToggle from '@/components/LanguageToggle';
import { Mail, Phone } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type Mode = 'email' | 'phone';

export default function Signup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('email');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const options: any = {
        password,
        options: { data: { full_name: name } },
      };

      if (mode === 'email') {
        options.email = identifier;
        options.options.emailRedirectTo = window.location.origin;
      } else {
        options.phone = identifier;
      }

      const { error } = await supabase.auth.signUp(options);
      if (error) throw error;

      if (mode === 'email') {
        toast.success('Check your email to verify your account');
      } else {
        toast.success('Account created!');
      }
      navigate('/login');
    } catch (err: any) {
      toast.error(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex justify-end p-4">
        <LanguageToggle />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-12">
        <div className="mb-8 text-center animate-fade-in">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-2xl font-bold">
            J
          </div>
          <h1 className="text-2xl font-bold text-foreground">{t('appName')}</h1>
          <p className="text-sm text-muted-foreground">{t('tagline')}</p>
        </div>

        <div className="w-full max-w-sm animate-slide-up">
          <div className="mb-6 flex rounded-lg bg-muted p-1">
            <button
              onClick={() => setMode('email')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'email' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              <Mail className="h-4 w-4" /> {t('email')}
            </button>
            <button
              onClick={() => setMode('phone')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'phone' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              <Phone className="h-4 w-4" /> {t('phone')}
            </button>
          </div>

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <Label htmlFor="name">{t('name')}</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="identifier">{mode === 'email' ? t('email') : t('phone')}</Label>
              <Input
                id="identifier"
                type={mode === 'email' ? 'email' : 'tel'}
                placeholder={mode === 'email' ? 'you@example.com' : '+2526xxxxxxx'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">{t('password')}</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? '...' : t('signup')}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t('hasAccount')}{' '}
            <button onClick={() => navigate('/login')} className="font-medium text-primary hover:underline">
              {t('login')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
