-- ============================================================================
-- 0051_fix_public_profile_identity.sql
--
-- WHY THIS FILE EXISTS (Phase 0B, H1):
--   The public site must be able to render a commenter's display name for an
--   approved comment WITHOUT exposing private profile or auth data. The
--   mechanism the application actually uses is a PostgREST *relation* named
--   `public_profile_identity` (queried directly via `supabase.from(...)` in
--   src/components/CommentsSection.tsx). It must remain a queryable relation.
--
--   Migration 0040 created it with `security_invoker = true`, which subjects
--   the view to `profiles` RLS. `profiles` has NO anonymous read policy (only
--   `profiles_select_own`), so a reader saw only their own row. Migration 0042
--   recreated it as a definer view (`security_invoker = false`) and restored
--   public commenter-name resolution. Migration 0044 reversed that back to
--   `security_invoker = true` (to quiet the Supabase Security Advisor), which
--   re-broke anonymous reads: on the live database the anon role now receives
--   HTTP 401 for `public_profile_identity` (verified against the project).
--
--   A plain SECURITY DEFINER function returning a scalar cannot replace this
--   object because the application depends on relation semantics
--   (`.select('id, display_name')` + `.in(...)`). Conversely a bare definer
--   view would re-trigger the Advisor's "Security Definer View" warning.
--
--   SOLUTION (hybrid, smallest compatible design):
--     * Keep the `public_profile_identity` VIEW (relation contract preserved,
--       no application change) and make it `security_invoker = true` so the
--       view itself is NOT a security definer object (Addresses the Advisor).
--     * Back the view with a single, tightly-scoped SECURITY DEFINER function
--       `public_profile_identity_rows()` that returns ONLY `(id, display_name)`
--       from `profiles`. The function pins `search_path = ''`, fully qualifies
--       every reference, and never exposes email or auth data.
--     * The privileged RLS-bypassing read is therefore isolated in one minimal
--       function (the Advisor-sanctioned pattern for controlled RLS bypass)
--       instead of being implicit in a definer view over an entire table.
--
--   Security model (unchanged guarantees):
--     * No SELECT grant is added to `profiles` for anon/authenticated; the
--       table remains readable only by the owning user and admins.
--     * Only `id` and `display_name` are ever SELECTable on the view/function.
--     * EXECUTE on the function is granted ONLY to `anon` and `authenticated`;
--       it is revoked from PUBLIC.
--     * `profiles` RLS, all other grants, and all existing policies are
--       untouched.
--
--   Idempotency:
--     * `DROP VIEW IF EXISTS` + `CREATE OR REPLACE VIEW` is used because
--       PostgreSQL cannot change a view's `security_invoker` flag in place
--       with `CREATE OR REPLACE`; the view must be recreated. The migration is
--       safe to run repeatedly.
--     * `CREATE OR REPLACE FUNCTION` and re-grants are idempotent.
--
--   This migration has NOT been applied to the remote Supabase database yet
--   (Phase 0B is a review/authoring step only). Apply only after human review.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. Minimal SECURITY DEFINER data source for the identity view.
--    Returns ONLY (id, display_name) for every profile row. This deliberately
--    bypasses profiles RLS because it is the single, explicit, public
--    projection of profiles used to render commenter names. It never touches
--    email or any auth data.
-- ============================================================================
create or replace function public.public_profile_identity_rows()
returns table (
    id           uuid,
    display_name text
)
language sql
stable
security definer
set search_path = ''
as $$
    select p.id, p.display_name
    from public.profiles as p
    where p.id is not null
$$;

-- The function is only needed by the public identity view. Explicitly revoke
-- from PUBLIC and grant EXECUTE only to the roles that render public content.
revoke all on function public.public_profile_identity_rows() from public;
grant execute on function public.public_profile_identity_rows() to anon, authenticated;

comment on function public.public_profile_identity_rows() is
    'Minimal SECURITY DEFINER projection exposing only (id, display_name) from '
    'profiles for public commenter-name resolution. Never exposes email or auth '
    'data. search_path is pinned to '' and every reference is fully qualified.';

-- ============================================================================
-- 2. The public identity VIEW (the relation the application queries).
--    `security_invoker = true` so the view itself runs with the caller's
--    permissions and is NOT a security-definer object. Its only data source is
--    the narrow function above, which anon/authenticated may EXECUTE.
-- ============================================================================
drop view if exists public.public_profile_identity;

create or replace view public.public_profile_identity
with (security_invoker = true)
as
    select rows.id, rows.display_name
    from public.public_profile_identity_rows() as rows;

grant select on public.public_profile_identity to anon, authenticated;

comment on view public.public_profile_identity is
    'Public read-only view exposing only commenter identity (id, display_name). '
    'Backed by the SECURITY DEFINER function public_profile_identity_rows() so '
    'anonymous/authenticated readers can resolve names without any SELECT on '
    'profiles and without RLS-weakening.';

COMMIT;
