import { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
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

const categories = ['food', 'transport', 'utilities', 'rent', 'health', 'education', 'entertainment', 'other'] as const;

export default function AddExpense() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id: editId } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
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
  const [sharedFlow, setSharedFlow] = useState<null | 'scanning' | 'saving' | 'success'>(null);

  // Load existing expense for edit
  useEffect(() => {
    if (!editId) return;
    supabase.from('expenses').select('*').eq('id', editId).maybeSingle().then(({ data, error }) => {
      if (error || !data) {
        toast.error('Not found');
        navigate('/expenses');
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

  const persistExpense = useCallback(async (record: {
    user_id: string;
    amount: number;
    category: string;
    currency: Currency;
    date: string;
    description: string | null;
  }) => {
    if (!navigator.onLine) {
      addToOfflineQueue({ table: 'expenses', data: record });
      toast.success(i18n.language === 'so' ? 'Offline — waa la kaydiyay' : 'Saved offline — will sync when online');
      return true;
    }
    try {
      const { error } = await supabase.from('expenses').insert(record);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success(i18n.language === 'so' ? 'Kharashaadka waa la kaydiyay' : 'Expense saved');
      return true;
    } catch {
      addToOfflineQueue({ table: 'expenses', data: record });
      toast.success(i18n.language === 'so' ? 'Offline — waa la kaydiyay' : 'Saved offline — will sync when online');
      return true;
    }
  }, [i18n.language, queryClient]);

  const processImage = useCallback(async (file: File, autoSave = false) => {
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

      const nextAmount = data.amount ? String(data.amount) : '';
      const nextDate = data.date || new Date().toISOString().split('T')[0];
      const nextCategory = data.category && categories.includes(data.category) ? data.category : '';
      const nextDescription =
        (i18n.language === 'so' ? data.description_so : data.description_en) || '';

      if (nextAmount) setAmount(nextAmount);
      setDate(nextDate);
      if (nextCategory) setCategory(nextCategory);
      if (nextDescription) setDescription(nextDescription);

      setScanResult('success');
      toast.success(i18n.language === 'so' ? 'Rasiidka waa la aqriyay!' : 'Receipt scanned successfully!');

      // Auto-save when triggered by a shared image and AI extracted enough info
      if (autoSave && user && nextAmount && parseFloat(nextAmount) > 0 && nextCategory) {
        setSharedFlow('saving');
        const ok = await persistExpense({
          user_id: user.id,
          amount: parseFloat(nextAmount),
          category: nextCategory,
          currency: 'USD',
          date: nextDate,
          description: nextDescription || null,
        });
        if (ok) {
          setSharedFlow('success');
          await new Promise((r) => setTimeout(r, 900));
          navigate('/expenses');
        } else {
          setSharedFlow(null);
        }
      } else if (autoSave) {
        setSharedFlow(null);
        toast.info(
          i18n.language === 'so'
            ? 'Fadlan dhameystir xogta oo kaydi'
            : 'Please complete the details and save'
        );
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      setScanResult('error');
      if (autoSave) setSharedFlow(null);
      toast.error(err.message || 'Failed to scan receipt');
    } finally {
      setScanning(false);
    }
  }, [i18n.language, user, persistExpense, navigate]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processImage(file);
  };

  // Pick up image shared into the app from another app (Web Share Target)
  useEffect(() => {
    if (isEdit) return;
    if (searchParams.get('shared') !== '1') return;
    if (!user) return; // wait for auth so auto-save can attribute to a user
    let cancelled = false;
    (async () => {
      try {
        const cache = await caches.open('shared-receipt-cache');
        const res = await cache.match('/__shared-receipt');
        if (!res) return;
        const blob = await res.blob();
        await cache.delete('/__shared-receipt');
        if (cancelled) return;
        const filename = decodeURIComponent(res.headers.get('X-Shared-Filename') || 'receipt');
        const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
        searchParams.delete('shared');
        setSearchParams(searchParams, { replace: true });
        setSharedFlow('scanning');
        await processImage(file, true);
      } catch (err) {
        console.error('Shared image load failed', err);
        setSharedFlow(null);
        searchParams.delete('shared');
        setSearchParams(searchParams, { replace: true });
      }
    })();
    return () => { cancelled = true; };
  }, [isEdit, searchParams, setSearchParams, processImage, user]);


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
        const { error } = await supabase.from('expenses').update(record).eq('id', editId);
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ['expenses'] });
        toast.success(i18n.language === 'so' ? 'Waa la cusbooneysiiyay' : 'Updated');
        navigate('/expenses');
      } catch (err: any) {
        toast.error(err.message || 'Failed to update');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!navigator.onLine) {
      addToOfflineQueue({ table: 'expenses', data: record });
      toast.success(i18n.language === 'so' ? 'Offline — waa la kaydiyay' : 'Saved offline — will sync when online');
      navigate('/expenses');
      setSaving(false);
      return;
    }

    try {
      const { error } = await supabase.from('expenses').insert(record);
      if (error) throw error;
      toast.success(i18n.language === 'so' ? 'Kharashaadka waa la kaydiyay' : 'Expense saved');
      navigate('/expenses');
    } catch (err: any) {
      addToOfflineQueue({ table: 'expenses', data: record });
      toast.success(i18n.language === 'so' ? 'Offline — waa la kaydiyay' : 'Saved offline — will sync when online');
      navigate('/expenses');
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
      {sharedFlow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="mx-4 flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6 shadow-2xl">
            {sharedFlow === 'success' ? (
              <CheckCircle2 className="h-12 w-12 text-success" />
            ) : (
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            )}
            <div className="text-center">
              <p className="text-base font-semibold text-foreground">
                {sharedFlow === 'scanning' && (i18n.language === 'so' ? 'Waa la falanqeynayaa rasiidka...' : 'Scanning receipt...')}
                {sharedFlow === 'saving' && (i18n.language === 'so' ? 'Waa la kaydinayaa kharashka...' : 'Saving expense...')}
                {sharedFlow === 'success' && (i18n.language === 'so' ? 'Waa la kaydiyay!' : 'Saved successfully!')}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {sharedFlow === 'scanning' && (i18n.language === 'so' ? 'AI-gu wuxuu soo saarayaa xogta' : 'AI is extracting details')}
                {sharedFlow === 'saving' && (i18n.language === 'so' ? 'Fadlan sug...' : 'Please wait...')}
                {sharedFlow === 'success' && (i18n.language === 'so' ? 'Waxaad u gudbaysaa kharashaadka' : 'Redirecting to expenses')}
              </p>
            </div>
          </div>
        </div>
      )}
      <header className="flex items-center gap-3 px-4 pt-6 pb-4">
        <button onClick={() => navigate(-1)} className="rounded-lg p-2 text-foreground hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold text-foreground">
          {isEdit ? (i18n.language === 'so' ? 'Wax ka beddel' : 'Edit Expense') : t('addExpense')}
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
              {categories.map((c) => (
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
