-- Reseller Storefront Customization Config (Pricing Packages, Promo Strike Price, Testimonials, FAQ)
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

ALTER TABLE public.resellers
  ADD COLUMN IF NOT EXISTS storefront_config jsonb NOT NULL DEFAULT '{}'::jsonb;
