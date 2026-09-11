-- ============================================================================
-- 0058_translation_function_grants.sql
--
-- Fixes the post-deploy discovery made during the Phase C canary:
--   1. translation_jobs was created by migration 0057 with NO grants at all
--      (default privileges did not cover the migration-created table), so the
--      translate-article Edge Function (service_role) could not read it.
--   2. languages / user_roles / roles only granted service_role DML (no SELECT),
--      so loadPrimaryLanguage/loadTargetLanguage and isAdmin could not read them.
--   3. The 0057 queue triggers were SECURITY INVOKER, so an admin publishing or
--      editing a primary translation through the API (role 'authenticated')
--      would fail inside the trigger: authenticated has no translation_jobs
--      grants, and RLS is disabled on that table.
--
-- Fix: explicitly grant service_role what the function needs, and make the two
-- queue triggers SECURITY DEFINER (search_path is already set to '' in both,
-- and they only touch bookkeeping tables with values from NEW/OLD), so publish
-- and edit flows keep working without exposing row-level access to clients.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Function (service_role) grants
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.translation_jobs to service_role;
grant select on public.languages to service_role;
grant select on public.user_roles to service_role;
grant select on public.roles to service_role;

-- ----------------------------------------------------------------------------
-- 2. Queue triggers run as table owner so publish/edit DML by API clients
--    (authenticated) does not fail on the internal bookkeeping statements.
-- ----------------------------------------------------------------------------
alter function public.queue_translations_on_publish() security definer;
alter function public.mark_translations_outdated() security definer;