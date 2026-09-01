-- ============================================================================
-- 0040_public_user_accounts.sql
--
-- Public user account system (bookmarks, public profile identity, MFA helper).
--
-- This migration is deliberately SMALL and ADDITIVE because the account layer
-- already exists and is already secured:
--
--   * public.profiles  (0004)      — 1:1 with auth.users.id, auto-created by
--                                    sync_profile_from_auth (0025), self-service
--                                    RLS (read/update own), admin-only reads via
--                                    is_admin() policies.
--   * public.comments  (0014)      — ownership already enforced server-side:
--                                    comments.authid = auth.uid() on INSERT
--                                    (comments_insert_user forces status='pending'
--                                    and author = current user). Verified against
--                                    postgres anon/authenticated, NOT the client.
--
-- What this file adds:
--
--   1. saved_articles — bookmarks keyed by (user, article) with a composite
--      primary key so a duplicate save is impossible at the DB level. RLS lets
--      a user only insert/select/delete their OWN rows. There is deliberately
--      NO UPDATE path (ownership can never change).
--   2. public_profile_identity — a read-only VIEW exposing ONLY the safe public
--      display name (never email, never auth data) so anonymous/any reader can
--      render a commenter's name without exposing private account data.
--   3. public.user_mfa_enabled() — a SECURITY DEFINER helper that reports
--      whether the current user has a verified TOTP factor (used by the account
--      security UI and as a building block for a future admin-MFA policy).
--
-- Security notes (read before applying remotely):
--   * No change to admin authorization. is_admin() (0006) is untouched and no
--     new role is granted. A registered normal user is NOT an admin.
--   * No DELETE-on-user cleanup is needed here: saved_articles user_id and
--     article_id both reference their parents with ON DELETE CASCADE, so
--     deleting an account/article removes its bookmarks (no orphaned rows).
--   * The mfa helper is SECURITY DEFINER for the same reasons is_admin() is;
--     it sets search_path = '' and returns only a boolean (never row data).
--     Execute is revoked from PUBLIC and granted only to authenticated.
--   * Nothing here modifies migrations 0001-0039 or weakens existing RLS.
-- ============================================================================

-- ============================================================================
-- 1. saved_articles
-- ============================================================================
create table if not exists public.saved_articles (
    user_id    uuid not null references public.profiles (id) on delete cascade,
    article_id uuid not null references public.articles (id) on delete cascade,
    created_at timestamptz not null default now(),

    primary key (user_id, article_id)
);

-- Useful when showing "who saved this" or admin tooling (indexed for the FK).
create index if not exists saved_articles_article_id_idx
    on public.saved_articles (article_id);

alter table public.saved_articles enable row level security;

-- A user may only manage their own bookmarks. Insert + select + delete are
-- scoped to the current authenticated identity; there is NO update policy, so
-- ownership (user_id) can never be changed.
create policy "saved_articles_insert_own" on public.saved_articles
    for insert
    to authenticated
    with check (user_id = auth.uid());

create policy "saved_articles_select_own" on public.saved_articles
    for select
    to authenticated
    using (user_id = auth.uid());

create policy "saved_articles_delete_own" on public.saved_articles
    for delete
    to authenticated
    using (user_id = auth.uid());

-- Grants so the RLS policies are reachable via the public API. No update grant.
grant insert, select, delete on table public.saved_articles to authenticated;

-- ============================================================================
-- 2. public_profile_identity (commenter display names)
-- ============================================================================
--
-- profiles is intentionally private (a user may SELECT only their own row,
-- 0004). To show a commenter's display name publicly without leaking email or
-- auth data, expose a minimal view. Anonymous readers and any authenticated
-- user can read it; it contains only id + display_name.
create or replace view public.public_profile_identity
with (security_invoker = true)
as
    select p.id, p.display_name
    from public.profiles p;

grant select on public.public_profile_identity to anon, authenticated;

-- ============================================================================
-- 3. public.user_mfa_enabled() — MFA status helper
-- ============================================================================
--
-- Reports whether the current authenticated user has at least one VERIFIED
-- TOTP factor. The account-security UI uses this to show MFA state. It is also
-- a safe building block for future admin-MFA policies (see the staged-rollout
-- note in the engineering report) — but is NOT wired into any gate here so no
-- existing admin is ever locked out.
--
-- SECURITY DEFINER is required to read auth.mfa_factors (which is otherwise not
-- readable by the API role). It returns only a boolean and fully-qualifies
-- references with search_path = ''.

create or replace function public.user_mfa_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from auth.mfa_factors f
        where f.user_id = auth.uid()
          and f.status = 'verified'
          and f.factor_type = 'totp'
    );
$$;

revoke all on function public.user_mfa_enabled() from public;
grant execute on function public.user_mfa_enabled() to authenticated;
