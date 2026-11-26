-- 1. Status enum
CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected');

-- 2. user_status table
CREATE TABLE public.user_status (
  user_id UUID PRIMARY KEY,
  status public.approval_status NOT NULL DEFAULT 'pending',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_status ENABLE ROW LEVEL SECURITY;

-- 3. Policies
CREATE POLICY "Users can view own status"
  ON public.user_status FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all statuses"
  ON public.user_status FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert statuses"
  ON public.user_status FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update statuses"
  ON public.user_status FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete statuses"
  ON public.user_status FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 4. updated_at trigger
CREATE TRIGGER trg_user_status_updated_at
BEFORE UPDATE ON public.user_status
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. is_approved helper (security definer to bypass RLS in checks)
CREATE OR REPLACE FUNCTION public.is_approved(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_status
    WHERE user_id = _user_id AND status = 'approved'
  )
$$;

-- 6. Update signup trigger: assign 'user' role AND pending status
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
    ON CONFLICT DO NOTHING;
  INSERT INTO public.user_status (user_id, status) VALUES (NEW.id, 'pending')
    ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

-- 7. Backfill: existing users + admins are approved so app keeps working
INSERT INTO public.user_status (user_id, status, approved_at)
SELECT id, 'approved'::approval_status, now() FROM auth.users
ON CONFLICT (user_id) DO NOTHING;