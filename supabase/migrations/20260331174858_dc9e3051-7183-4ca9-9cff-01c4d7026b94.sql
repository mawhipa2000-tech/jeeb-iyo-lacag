ALTER TABLE public.expenses ADD COLUMN currency text NOT NULL DEFAULT 'USD';
ALTER TABLE public.income ADD COLUMN currency text NOT NULL DEFAULT 'USD';