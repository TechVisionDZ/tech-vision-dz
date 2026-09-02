-- ============================================================================
-- 0042_security_hardening_phase2.sql
--
-- Phase 2 of the security hardening plan. All changes are ADDITIVE and safe to
-- apply on an already-deployed database (no old policies are weakened; the
-- only policy DROPPED is media_insert_uploader, which this file replaces with
-- an admin-only policy matching the Phase 1 storage change).
--
--   P1. SERVER-ATTESTED RATE LIMITING on public write surfaces.
--       The public comment form, contact form, and newsletter signup accept
--       unauthenticated (or self-attested) writes with no DB-level guard, so a
--       single client can flood these tables. Per-IP limits can ONLY live at
--       the hosting/CDN layer (see deploy/security-headers.conf and note 1
--       below); here we add strong per-identity DB triggers where an identity
--       exists:
--         * comments            — throttle per author_id (authenticated write).
--         * contact_messages    — throttle per email (anon write keyed by the
--                                 submitted address; no IP column exists).
--         * newsletter_subscribers — already unique on lower(email), so a given
--                                 address cannot be inserted twice; no trigger.
--
--   P2. MEDIA METADATA INSERT IS ADMIN-ONLY.
--       Since Phase 1 (0041) restricted storage OBJECT uploads to admins, the
--       `media_insert_uploader` policy (which let ANY authenticated user insert
--       a media metadata row owned by themselves) could only ever create
--       orphaned metadata rows with no underlying object. It is dropped; only
--       the existing admin INSERT policy remains.
--
--   P2. SERVER-ATTESTED AUDIT LOGGING.
--       The client currently calls writeAdminAuditLog() (a best-effort insert)
--       after admin actions. It can be bypassed (or the actor forged via the
--       client) and is never fire-and-forget. These triggers write audit rows
--       from the DATABASE at the moment a mutation actually commits, capturing
--       the real auth.uid() actor and old/new values unconditionally:
--         * site_settings  (UPDATE, DELETE — singleton row)
--         * social_links   (INSERT, UPDATE, DELETE)
--         * user_roles     (INSERT = role granted, DELETE = role revoked)
--       Articles/authors/categories/tags/media are NOT covered by triggers:
--       they already route CLI edits through the client audit path, and adding
--       table triggers to every one of them is out of scope for this batch
--       (documented in the final report).
--
--   P2. HIDE authors.profile_id FROM anon.
--       The `authors_select_public` policy exposes every column — including
--       profile_id (a user UUID that ties an author to an auth identity) — to
--       anon. Admins legitimately need profile_id (author<->profile linking), so
--       we cannot restrict the whole authenticated role. Fix:
--         * A new `public_authors` SECURITY DEFINER view exposing ONLY the safe
--           public columns, with author_translations returned as a self-contained
--           JSON array (never profile_id). The public author surface
--           (src/lib/supabase/queries/authors.ts) is switched to this view.
--         * anon column privileges on the base table are narrowed to the safe
--           columns, so article->author embeds read by anon cannot pull
--           profile_id either. `authenticated` (admins) keeps full access.
--
--   P3. FIX public_profile_identity SO COMMENTERS' NAMES ARE VISIBLE.
--       0040 created the view with security_invoker = true, which subjects it
--       to profiles RLS — so a reader only ever saw their OWN row and other
--       commenters' display names returned nothing (functional defect). Recreated
--       with security_invoker = false so it runs as the owner (postgres) and
--       can expose the single safe public column (display_name); it still
--       never exposes email or auth data.
--
-- NOTES (read before applying remotely):
--   * SECURITY DEFINER functions set search_path = '' and fully qualify every
--     reference (defense against search_path hijacking), per project 0006.
--   * Ratelimits + audit inserts run as the function owner (postgres), so they
--     are NOT constrained by the caller's RLS — the count sees every row and
--     the audit row is always written. This is required and intended.
--   * The audit triggers log only the targeted tables; nothing here removes the
--     existing client audit path (it remains as a richer, UI-level record).
--   * No migration before 0042 is modified. Applied after 0041 only.
--   * [1] True per-IP rate limiting for the anon write surfaces still requires
--     the hosting/CDN layer (nginx limit_req, Cloudflare, or an Edge Function);
--     the DB triggers below are a complementary in-depth control, not a
--     replacement. See the final report + deploy/security-headers.conf.
-- ============================================================================

-- ============================================================================
-- P1. Server-attested rate limiting (BEFORE INSERT triggers)
-- ============================================================================

-- ---- helper: count submissions of the same identity within a window ---------
-- SECURITY DEFINER so the count sees EVERY row regardless of the caller's RLS
-- (anon cannot SELECT contact_messages at all, so a plain count would see 0).

create or replace function public.throttle_check_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_recent integer;
begin
    select count(*)
      into v_recent
      from public.comments c
     where c.author_id = new.author_id
       and c.created_at > now() - interval '10 minutes';

    if v_recent >= 5 then
        raise exception 'Too many comments posted recently. Please wait and try again.';
    end if;
    return new;
end;
$$;

revoke all on function public.throttle_check_comment() from public;

create trigger trg_comments_throttle
    before insert on public.comments
    for each row execute function public.throttle_check_comment();

-- ---- contact_messages: throttle by email ------------------------------------
create or replace function public.throttle_check_contact()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_recent integer;
begin
    select count(*)
      into v_recent
      from public.contact_messages m
     where lower(m.email) = lower(new.email)
       and m.created_at > now() - interval '10 minutes';

    if v_recent >= 1 then
        raise exception 'Too many messages submitted recently. Please wait and try again.';
    end if;
    return new;
end;
$$;

revoke all on function public.throttle_check_contact() from public;

create trigger trg_contact_messages_throttle
    before insert on public.contact_messages
    for each row execute function public.throttle_check_contact();

-- ============================================================================
-- P2. Media metadata INSERT is admin-only
-- ============================================================================

-- Any authenticated user could previously insert a media row they "own", but
-- storage uploads are now admin-only (0041), so this would only create orphaned
-- metadata with no underlying object. Keep only the admin INSERT policy.
drop policy if exists "media_insert_uploader" on public.media;

-- ============================================================================
-- P2. Server-attested audit logging triggers
-- ============================================================================

-- Shared SECURITY DEFINER writer: runs as owner so it always appends to the
-- immutable admin_audit_log regardless of the caller's role/RLS. The real
-- actor is always auth.uid() — never accepted from client input.
create or replace function public.audit_write_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_table   text;
    v_action  text;
    v_row_id  uuid;
    v_old     jsonb;
    v_new     jsonb;
begin
    v_table := tg_table_name;

    -- row_id must be set type-safely per table. admin_audit_log.row_id is a
    -- single uuid. Two triggered tables do NOT have a uuid `id`:
    --   * site_settings has a boolean PK (id = true)  -> NULL row_id.
    --   * user_roles   has a COMPOSITE PK (user_id, role_id) and no `id`
    --     column at all -> NULL row_id; the composite key is carried inside
    --     old_value/new_value jsonb instead.
    -- Only social_links has a genuine uuid `id`, populated from the record.
    if tg_table_name = 'site_settings' or tg_table_name = 'user_roles' then
        v_row_id := null;
    elsif tg_op = 'INSERT' then
        v_row_id := new.id::uuid;
    elsif tg_op = 'UPDATE' then
        v_row_id := old.id::uuid;
    else
        v_row_id := old.id::uuid;
    end if;

    if tg_op = 'INSERT' then
        v_action := 'insert';
        v_old    := null;
        v_new    := to_jsonb(new);
    elsif tg_op = 'UPDATE' then
        v_action := 'update';
        v_old    := to_jsonb(old);
        v_new    := to_jsonb(new);
    elsif tg_op = 'DELETE' then
        v_action := 'delete';
        v_old    := to_jsonb(old);
        v_new    := null;
    else
        return null;
    end if;

    insert into public.admin_audit_log (actor_id, action, table_name, row_id, old_value, new_value)
    values (auth.uid(), v_action, v_table, v_row_id, v_old, v_new);

    return coalesce(new, old);
end;
$$;

revoke all on function public.audit_write_entry() from public;

-- ---- site_settings (single row) --------------------------------------------
create trigger trg_admin_audit_site_settings_update
    before update on public.site_settings
    for each row execute function public.audit_write_entry();

create trigger trg_admin_audit_site_settings_delete
    before delete on public.site_settings
    for each row execute function public.audit_write_entry();

-- ---- social_links -----------------------------------------------------------
create trigger trg_admin_audit_social_links_insert
    before insert on public.social_links
    for each row execute function public.audit_write_entry();

create trigger trg_admin_audit_social_links_update
    before update on public.social_links
    for each row execute function public.audit_write_entry();

create trigger trg_admin_audit_social_links_delete
    before delete on public.social_links
    for each row execute function public.audit_write_entry();

-- ---- user_roles (grant/revoke) ---------------------------------------------
create trigger trg_admin_audit_user_roles_insert
    before insert on public.user_roles
    for each row execute function public.audit_write_entry();

create trigger trg_admin_audit_user_roles_delete
    before delete on public.user_roles
    for each row execute function public.audit_write_entry();

-- ============================================================================
-- P2. Hide authors.profile_id from anon (public view + narrowed column grants)
-- ============================================================================

-- Public-safe author view. SECURITY DEFINER (owner postgres) so it can read
-- author_translations across the RLS boundary; exposes only the safe public
-- columns plus a self-contained JSON array of translations. profile_id is
-- deliberately absent.
create or replace view public.public_authors
with (security_invoker = false)
as
    select
        a.id,
        a.slug,
        a.avatar_url,
        a.is_active,
        coalesce(
            jsonb_agg(
                jsonb_build_object(
                    'language_code', t.language_code,
                    'display_name', t.display_name,
                    'bio',          t.bio,
                    'slug',         t.slug
                )
                order by t.language_code
            ) filter (where t.author_id is not null),
            '[]'::jsonb
        ) as author_translations
    from public.authors a
    left join public.author_translations t on t.author_id = a.id
    where a.is_active = true
    group by a.id;

comment on view public.public_authors is
    'Public author surface exposing only safe columns; profile_id is never exposed.';

grant select on public.public_authors to anon, authenticated;

-- Narrow anon's column access on the base table to the safe public columns.
-- This protects article->author embeds (which PostgREST resolves on the base
-- table) so an anon client cannot read profile_id by requesting it explicitly.
-- authenticated (including admins) keeps full access for author<->profile
-- linking and back-office management.
revoke select on table public.authors from anon;
grant select (id, slug, avatar_url, is_active)
    on table public.authors to anon;

-- ============================================================================
-- P3. Fix public_profile_identity (commenter display names)
-- ============================================================================

-- Recreate without security_invoker so it runs as the owner (postgres) and can
-- expose every user's display_name to a reader — fixing the 0040 defect where a
-- viewer only saw their own row. Only id + display_name are exposed (never
-- email or auth data), so this remains safe and additive.
drop view public.public_profile_identity;

create or replace view public.public_profile_identity
as
    select p.id, p.display_name
    from public.profiles p;

grant select on public.public_profile_identity to anon, authenticated;
