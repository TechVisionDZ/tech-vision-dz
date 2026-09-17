-- ============================================================================
-- 0061_security_hardening_phase3.sql
--
-- Defense-in-depth hardening (additive — no behavior change for legitimate
-- flows). Three independent corrections:
--
--   1. translation_jobs: enable RLS.
--      0057 disabled RLS relying on the absence of default-grant table access
--      for anon/authenticated (0058 confirmed this was the case at deploy
--      time). Enabling RLS is the correct posture: service_role bypasses it,
--      and the two SECURITY DEFINER triggers (queue_translations_on_publish,
--      mark_translations_outdated) bypass it because they are owned by the
--      table owner (postgres). No policies = deny-by-default for
--      anon/authenticated callers.
--
--   2. Revoke PUBLIC execute on two SECURITY DEFINER trigger functions that
--      0058 made SECURITY DEFINER but never revoked the default PUBLIC
--      execute grant. These functions reference NEW/OLD (trigger context) so
--      direct RPC invocation always errors; revoking the unused path is pure
--      posture improvement.
--
--   3. affiliate_links: add a scheme allowlist CHECK (mirrors the existing
--      download_links_scheme_whitelist from 0054) to block stored XSS via
--      javascript:/data: URLs in the /go/:slug redirect page.
--      NOT VALID first (never fails on legacy data), then VALIDATE.
--      If VALIDATE fails, the data must be cleaned first and the constraint
--      validated manually.
-- ============================================================================

-- 1. Enable RLS on translation_jobs -----------------------------------------
alter table public.translation_jobs enable row level security;
-- No policies created — anon/authenticated callers are denied by default.
-- service_role (Edge Function) and SECURITY DEFINER triggers (postgres-owned)
-- bypass RLS; all existing flows are unaffected.

-- 2. Revoke PUBLIC execute on trigger-only SECURITY DEFINER functions ---------
revoke execute on function public.queue_translations_on_publish() from public;
revoke execute on function public.mark_translations_outdated() from public;

-- 3. Scheme allowlist on affiliate_links.destination_url ----------------------
-- The /go/:slug redirect page navigates via window.location.replace(url), so
-- javascript: or data: URLs would become stored XSS. The admin UI already
-- validates https, but this CHECK is the DB-level guard.
alter table public.affiliate_links
  add constraint affiliate_links_scheme_whitelist
  check (destination_url ~* '^https?://')
  not valid;

-- Validate existing rows. If this fails, find and fix the non-http(s) rows
-- first, then run:
--   ALTER TABLE public.affiliate_links
--     VALIDATE CONSTRAINT affiliate_links_scheme_whitelist;
alter table public.affiliate_links
  validate constraint affiliate_links_scheme_whitelist;
