-- Performance Indexes for Supabase Nano / High-Concurrency Public & Reseller Queries
-- Safe & idempotent: uses CREATE INDEX IF NOT EXISTS

-- 1. Reseller dashboard & monthly recap (called on auto-sync & recap tab)
CREATE INDEX IF NOT EXISTS idx_invitations_reseller_created
  ON public.invitations (reseller_id, created_at DESC)
  WHERE reseller_id IS NOT NULL;

-- 2. Client lookup by WhatsApp on /cek-undangan
CREATE INDEX IF NOT EXISTS idx_invitations_whatsapp
  ON public.invitations (whatsapp);

-- 3. Admin & reseller upcoming events filter
CREATE INDEX IF NOT EXISTS idx_invitations_status_created
  ON public.invitations (status, created_at DESC);

-- 4. Guest list & PRO QR check-in lookups
CREATE INDEX IF NOT EXISTS idx_guests_invitation_id
  ON public.guests (invitation_id);

-- 5. Guestbook comments sorted newest-first per invitation
CREATE INDEX IF NOT EXISTS idx_guest_comments_invitation_created
  ON public.guest_comments (invitation_id, created_at DESC);

-- 6. Fast case-insensitive storefront lookup by subdomain slug & custom domain
CREATE INDEX IF NOT EXISTS idx_resellers_landing_slug_lower
  ON public.resellers (LOWER(landing_slug))
  WHERE landing_slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_resellers_custom_domain_lower
  ON public.resellers (LOWER(custom_domain))
  WHERE custom_domain IS NOT NULL;
