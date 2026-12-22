-- Per-Reseller Web Push Subscriptions
-- Isolates reseller push subscriptions (reseller_id IS NOT NULL) from Bintarti Admin (reseller_id IS NULL)

ALTER TABLE public.push_subscriptions
  ADD COLUMN IF NOT EXISTS reseller_id uuid REFERENCES public.resellers(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_reseller_id
  ON public.push_subscriptions (reseller_id);
