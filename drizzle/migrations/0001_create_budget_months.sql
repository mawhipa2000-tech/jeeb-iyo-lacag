CREATE TABLE public.budget_months (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  month date NOT NULL,
  income_target numeric NOT NULL DEFAULT 0,
  spending_limit numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, month)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.budget_months TO authenticated;
GRANT ALL ON public.budget_months TO service_role;
ALTER TABLE public.budget_months ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own budget months" ON public.budget_months FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own budget months" ON public.budget_months FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own budget months" ON public.budget_months FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own budget months" ON public.budget_months FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_budget_months_updated_at BEFORE UPDATE ON public.budget_months FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();