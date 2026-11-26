import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { addToOfflineQueue } from '@/lib/offlineQueue';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Camera, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { CURRENCIES, type Currency } from '@/lib/currency';
import BottomNav from '@/components/BottomNav';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const incomeCategories = ['salary', 'business', 'freelance', 'investment', 'other'] as const;

export default function AddIncome() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id: editId } = useParams<{ id: string }>();
  const isEdit = !!editId;
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<'success' | 'error' | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(!isEdit);

  useEffect(() => {
    if (!editId) return;
    supabase.from('income').select('*').eq('id', editId).maybeSingle().then(({ data, error }) => {
      if (error || !data) {
        toast.error('Not found');
        navigate('/income');
        return;
      }
      setAmount(String(data.amount));
      setCategory(data.category);
      setCurrency((data.currency as Currency) || 'USD');
      setDate(data.date);
      setDescription(data.description || '');
      setLoaded(true);
    });
  }, [editId]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setScanResult(null);
    setScanning(true);

    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const { data, error } = await supabase.functions.invoke('scan-receipt', {
        body: { imageBase64: base64 },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      if (data.amount) setAmount(String(data.amount));
      if (data.date) setDate(data.date);
      if (data.category && incomeCategories.includes(data.category)) setCategory(data.category);

      const desc = i18n.language === 'so' ? data.description_so : data.description_en;
      if (desc) setDescription(desc);

      setScanResult('success');
      toast.success(i18n.language === 'so' ? 'Rasiidka waa la aqriyay!' : 'Receipt scanned successfully!');
    } catch (err: any) {
      console.error('Scan error:', err);
      setScanResult('error');
      toast.error(err.message || 'Failed to scan receipt');
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    const record = {
      user_id: user.id,
      amount: parseFloat(amount),
      category,
      currency,
      date,
      description: description || null,
    };

    if (isEdit) {
      try {
        const { error } = await supabase.from('income').update(record).eq('id', editId);
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ['income'] });
        toast.success(i18n.language === 'so' ? 'Waa la cusbooneysiiyay' : 'Updated');
        navigate('/income');
      } catch (err: any) {
        toast.error(err.message || 'Failed to update');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!navigator.onLine) {
      addToOfflineQueue({ table: 'income', data: record });
      toast.success(i18n.language === 'so' ? 'Offline — waa la kaydiyay' : 'Saved offline — will sync when online');
      navigate('/income');
      setSaving(false);
      return;
    }

    try {
      const { error } = await supabase.from('income').insert(record);
      if (error) throw error;
      toast.success(i18n.language === 'so' ? 'Dakhliga waa la kaydiyay' : 'Income saved');
      navigate('/income');
    } catch (err: any) {
      addToOfflineQueue({ table: 'income', data: record });
      toast.success(i18n.language === 'so' ? 'Offline — waa la kaydiyay' : 'Saved offline — will sync when online');
      navigate('/income');
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 pt-6 pb-4">
        <button onClick={() => navigate(-1)} className="rounded-lg p-2 text-foreground hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold text-foreground">
          {isEdit ? (i18n.language === 'so' ? 'Wax ka beddel' : 'Edit Income') : t('addIncome')}
        </h1>
      </header>

      {/* AI Upload — only in create mode */}
      {!isEdit && (
        <div className="mx-4 mb-4">
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />

          {previewUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-border bg-card">
              <img src={previewUrl} alt="Receipt" className="h-40 w-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-foreground/30">
                {scanning && (
                  <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-medium text-foreground shadow-lg">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    {i18n.language === 'so' ? 'Waa la falanqeynayaa...' : 'Analyzing...'}
                  </div>
                )}
                {scanResult === 'success' && (
                  <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-medium text-success shadow-lg">
                    <CheckCircle2 className="h-4 w-4" />
                    {i18n.language === 'so' ? 'Waa la helay!' : 'Extracted!'}
                  </div>
                )}
                {scanResult === 'error' && (
                  <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-medium text-destructive shadow-lg">
                    <XCircle className="h-4 w-4" />
                    {i18n.language === 'so' ? 'Wuu fashilmay' : 'Failed'}
                  </div>
                )}
              </div>
              {!scanning && (
                <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-2 right-2 rounded-lg bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-md hover:bg-muted">
                  {i18n.language === 'so' ? 'Beddel' : 'Change'}
                </button>
              )}
            </div>
          ) : (
            <button onClick={() => fileInputRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/50 py-8 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary">
              <Camera className="h-5 w-5" />
              {t('uploadReceipt')} — {t('aiExtract')}
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 px-4">
        <div>
          <Label htmlFor="amount">{t('amount')} (USD)</Label>
          <Input id="amount" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div>
          <Label>{t('category')}</Label>
          <Select value={category} onValueChange={setCategory} required>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {incomeCategories.map((c) => (
                <SelectItem key={c} value={c}>{t(c)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="date">{t('date')}</Label>
          <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="desc">{t('description')}</Label>
          <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" className="flex-1" onClick={() => navigate(-1)}>{t('cancel')}</Button>
          <Button type="submit" className="flex-1" disabled={saving}>{saving ? '...' : t('save')}</Button>
        </div>
      </form>

      <BottomNav />
    </div>
  );
}
