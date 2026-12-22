-- ============================================================================
-- Bintarti Reseller System (Fase 1: Database Foundation & RBAC)
-- Run this migration once in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Create resellers table
CREATE TABLE IF NOT EXISTS public.resellers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  owner_name text NOT NULL,
  whatsapp text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),

  -- Wholesale unit pricing used for monthly billing recap
  price_regular integer NOT NULL DEFAULT 25000 CHECK (price_regular >= 0),
  price_pro integer NOT NULL DEFAULT 45000 CHECK (price_pro >= 0),

  -- Light White-Label branding configuration
  brand_name text NOT NULL,
  logo_url text,
  footer_text text,
  hide_brand_footer boolean NOT NULL DEFAULT false,

  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resellers_auth_user_id ON public.resellers (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_resellers_status ON public.resellers (status);

-- Keep updated_at fresh automatically
CREATE OR REPLACE FUNCTION public.set_resellers_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_resellers_updated_at ON public.resellers;
CREATE TRIGGER trg_resellers_updated_at
  BEFORE UPDATE ON public.resellers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_resellers_updated_at();

-- Enable strict Row Level Security on resellers
ALTER TABLE public.resellers ENABLE ROW LEVEL SECURITY;

-- Resellers can read only their own profile via authenticated JWT; all writes go through server service_role APIs
DROP POLICY IF EXISTS "resellers_select_own" ON public.resellers;
CREATE POLICY "resellers_select_own"
  ON public.resellers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = auth_user_id);

-- 2. Extend invitations table (100% backward-compatible with existing rows)
ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS reseller_id uuid REFERENCES public.resellers(id) ON DELETE SET NULL;

ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS created_by_role text NOT NULL DEFAULT 'customer';

ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS reseller_unit_price integer NOT NULL DEFAULT 0;

ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS reseller_billing_status text NOT NULL DEFAULT 'unpaid';

ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS reseller_billing_paid_at timestamptz;

-- Ensure billing status constraint exists cleanly
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'invitations_reseller_billing_status_check'
  ) THEN
    ALTER TABLE public.invitations
      ADD CONSTRAINT invitations_reseller_billing_status_check
      CHECK (reseller_billing_status IN ('unpaid', 'paid'));
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_invitations_reseller_created
  ON public.invitations (reseller_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_invitations_reseller_billing
  ON public.invitations (reseller_id, reseller_billing_status);

-- 3. Grant explicit Super Admin role to primary admin account in Supabase Auth
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE lower(email) = 'fauzanr644@gmail.com';
