-- Reseller Storefront / Landing Page Add-On Migration (3-Tier Packages)
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

ALTER TABLE public.resellers
  ADD COLUMN IF NOT EXISTS landing_plan text NOT NULL DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS landing_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS landing_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS landing_slug text,
  ADD COLUMN IF NOT EXISTS custom_domain text,
  ADD COLUMN IF NOT EXISTS custom_domain_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS landing_theme text NOT NULL DEFAULT 'minimalist',
  ADD COLUMN IF NOT EXISTS landing_headline text,
  ADD COLUMN IF NOT EXISTS landing_subheadline text,
  ADD COLUMN IF NOT EXISTS landing_instagram text,
  ADD COLUMN IF NOT EXISTS sell_price_regular integer NOT NULL DEFAULT 50000,
  ADD COLUMN IF NOT EXISTS sell_price_pro integer NOT NULL DEFAULT 99000;

-- Ensure valid check constraints exist (drop & recreate safely)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'resellers_landing_plan_check'
  ) THEN
    ALTER TABLE public.resellers
      ADD CONSTRAINT resellers_landing_plan_check
      CHECK (landing_plan IN ('standard', 'landing_subdomain', 'landing_domain'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'resellers_landing_theme_check'
  ) THEN
    ALTER TABLE public.resellers
      ADD CONSTRAINT resellers_landing_theme_check
      CHECK (landing_theme IN ('minimalist', 'luxury', 'friendly'));
  END IF;
END $$;

-- Case-insensitive unique indexes for slug and custom domain (ignoring NULLs)
CREATE UNIQUE INDEX IF NOT EXISTS idx_resellers_landing_slug_unique
  ON public.resellers (LOWER(landing_slug))
  WHERE landing_slug IS NOT NULL AND landing_slug <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_resellers_custom_domain_unique
  ON public.resellers (LOWER(custom_domain))
  WHERE custom_domain IS NOT NULL AND custom_domain <> '';
