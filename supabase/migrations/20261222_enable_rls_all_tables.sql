-- Security Advisor Hardening: Enable RLS on all public tables exposed to PostgREST.
-- All application reads/writes now run exclusively through authenticated or sanitized Next.js API routes
-- using SUPABASE_SERVICE_ROLE_KEY, so no public anon/authenticated PostgREST policies are needed.
--
-- IMPORTANT: Deploy the updated Next.js code FIRST before running this SQL so public invitations,
-- comments, guests, and OG metadata already use the server-side API routes.

ALTER TABLE public.guest_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'webhook_logs'
  ) THEN
    EXECUTE 'ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'music_catalog'
  ) THEN
    EXECUTE 'ALTER TABLE public.music_catalog ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;
