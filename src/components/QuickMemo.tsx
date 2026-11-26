import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StickyNote, Save, Loader2 } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export default function QuickMemo() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [memo, setMemo] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) return;
    (supabase.from('memos' as any) as any)
      .select('content')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data?.content) setMemo(data.content);
        setLoaded(true);
      });
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { data: existing } = await (supabase.from('memos' as any) as any)
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        await (supabase.from('memos' as any) as any).update({ content: memo }).eq('id', existing.id);
      } else {
        await (supabase.from('memos' as any) as any).insert({ user_id: user.id, content: memo });
      }
      toast.success(i18n.language === 'so' ? 'Waa la kaydiyay' : 'Memo saved');
    } catch {
      toast.error(i18n.language === 'so' ? 'Khalad' : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-2 flex items-center gap-2">
        <StickyNote className="h-4 w-4 text-accent" />
        <h3 className="text-sm font-semibold text-foreground">
          {i18n.language === 'so' ? 'Xusuusin Degdeg ah' : 'Quick Memo'}
        </h3>
      </div>
      <Textarea
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        placeholder={i18n.language === 'so' ? 'Wax halkan ku qor...' : 'Write a note...'}
        rows={3}
        className="mb-2 resize-none"
      />
      <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
        {i18n.language === 'so' ? 'Kaydi' : 'Save'}
      </Button>
    </div>
  );
}
