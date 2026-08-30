-- ============================================================================
-- 0006_security_definer_helpers.sql
--
-- Security-definer helper functions used by RLS policies throughout the
-- schema. This file defines `is_admin()` only, because it is the only helper
-- whose dependency tables (roles, profiles, user_roles) all exist by this
-- point. `is_author()` and `current_author_id()` are defined with authors
-- (0008); `is_author_of()` is defined with articles (0011) — they must not
-- appear here because PostgreSQL validates function bodies at creation time.
--
-- PRIVILEGE-ESCALATION NOTES (read before modifying):
--   * SECURITY DEFINER runs as the function owner (postgres/service_role),
--     bypassing RLS. That is exactly why these are used: a policy cannot do
--     its own recursive join through user_roles without hitting RLS.
--   * Every function sets `search_path = ''` and fully qualifies
--     schema.table references so a caller cannot hijack resolution via
--     search_path (defense against a classic SECURITY DEFINER attack).
--   * Functions return a boolean or a simple uuid only; they never return
--     row data, so they cannot be used to exfiltrate protected rows.
--   * Execute is revoked from PUBLIC and granted only to the roles that run
--     the policies that call them (authenticated). anon is not granted these.
-- ============================================================================

-- True when the current authenticated user holds the 'admin' role.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.user_roles ur
        join public.roles r on r.id = ur.role_id
        where ur.user_id = auth.uid()
          and r.name = 'admin'
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
