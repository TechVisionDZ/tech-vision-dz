-- 0086_phase3_security_cleanup.sql
-- Forward-only least-privilege cleanup identified during the security audit.
--
-- normalize_account_email() is a pure lower/trim helper that is only ever
-- called from inside SECURITY DEFINER server-side functions
-- (account_email_hash, and therefore request_account_deletion). It was granted
-- to `authenticated` in 0081 even though no client calls it directly. Removing
-- the grant closes an unnecessary RPC surface without changing behaviour:
-- SECURITY DEFINER functions keep working because they execute as their owner.

begin;

revoke execute on function public.normalize_account_email(text) from public, anon, authenticated;

commit;
