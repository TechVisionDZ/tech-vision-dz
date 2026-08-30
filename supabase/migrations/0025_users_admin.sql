-- ============================================================================
-- 0025_users_admin.sql
--
-- Phase F: Users & Roles admin module.
--
-- Strictly additive, per the approved plan:
--   * Grants that make the EXISTING RLS policies (0003-0007/0015) reachable
--     through the public API. The policies themselves keep their
--     public.is_admin() gates; nothing here weakens or removes them.
--   * Nullable auth-sync columns on public.profiles plus a SECURITY DEFINER
--     trigger on auth.users that mirrors ONLY safe, non-user-editable fields.
--   * A one-time backfill of current auth users into public.profiles
--     (preserves existing display data).
--   * An admin-only UPDATE policy for profiles (enforced, since the UPDATE
--     grant is column-limited, to display_name/avatar_url/preferred_language).
--   * A partial unique index on authors(profile_id) so one account cannot be
--     linked to multiple author records.
--   * A database-level backstop preventing removal of the final admin role.
--
-- Security notes:
--   * No grants to anon.
--   * No service-role key involved — this is schema only.
--   * No email UPDATE capability; the auth-sync columns are not writable via
--     the API (column-limited grant).
--   * The trigger/backfill only ever touch the synced (non-editable) fields;
--     display_name/avatar_url/preferred_language are never overwritten.
-- ============================================================================

-- ============================================================================
-- 1. Grants (make existing admin RLS policies reachable)
-- ============================================================================

-- Role catalog read (roles_select_authenticated, 0003).
grant select on public.roles to authenticated;

-- Role assignments by admins (user_roles_select_admin/insert_admin/delete_admin,
-- 0007). No UPDATE grant — roles are granted/revoked via insert/delete only,
-- matching the 0005 design.
grant select, insert, delete
on public.user_roles
to authenticated;

-- Admins (and self-service per profiles_update_own, 0004) may only update the
-- safe display columns. Email and the auth-sync columns are NOT updatable here.
grant update (display_name, avatar_url, preferred_language)
on public.profiles
to authenticated;

-- Makes the existing admin_audit_log_insert_admin policy (0015) reachable so
-- the best-effort audit writes can now persist.
grant insert
on public.admin_audit_log
to authenticated;

-- ============================================================================
-- 2. Profiles auth-sync columns (nullable, populated by trigger + backfill)
-- ============================================================================

alter table public.profiles
    add column if not exists last_sign_in_at    timestamptz,
    add column if not exists email_confirmed_at timestamptz,
    add column if not exists banned_until       timestamptz;

-- ============================================================================
-- 3. auth.users -> profiles synchronization
-- ============================================================================
--
-- SECURITY DEFINER: runs as the function owner (postgres) so it can write into
-- RLS-protected public.profiles from an auth.users trigger. It mirrors ONLY the
-- safe fields listed below and never exposes auth row data to any client.
-- Execute is revoked from PUBLIC so clients cannot invoke it directly.

create or replace function public.sync_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (
        id,
        email,
        created_at,
        last_sign_in_at,
        email_confirmed_at,
        banned_until
    )
    values (
        new.id,
        new.email,
        coalesce(new.created_at, now()),
        new.last_sign_in_at,
        new.email_confirmed_at,
        new.banned_until
    )
    on conflict (id) do update
    set email              = excluded.email,
        last_sign_in_at    = excluded.last_sign_in_at,
        email_confirmed_at = excluded.email_confirmed_at,
        banned_until       = excluded.banned_until;

    return new;
end;
$$;

revoke all on function public.sync_profile_from_auth() from public;

create trigger trg_auth_users_sync_profile
    after insert or update on auth.users
    for each row execute function public.sync_profile_from_auth();

-- ============================================================================
-- 4. Backfill existing auth users into profiles (preserves display data)
-- ============================================================================

insert into public.profiles (id, email, created_at, last_sign_in_at, email_confirmed_at, banned_until)
select
    u.id,
    u.email,
    coalesce(u.created_at, now()),
    u.last_sign_in_at,
    u.email_confirmed_at,
    u.banned_until
from auth.users u
on conflict (id) do update
set email              = excluded.email,
    last_sign_in_at    = excluded.last_sign_in_at,
    email_confirmed_at = excluded.email_confirmed_at,
    banned_until       = excluded.banned_until;

-- ============================================================================
-- 5. Admin profile UPDATE policy
-- ============================================================================
--
-- Authorized only when public.is_admin() is true (using + with check). Because
-- the UPDATE grant is column-limited to the safe display columns, an admin (or
-- a self-service user) can never edit email or the auth-sync fields through
-- this policy path.

create policy "profiles_update_admin" on public.profiles
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

-- ============================================================================
-- 6. Profile <-> author uniqueness
-- ============================================================================

create unique index if not exists authors_profile_id_unique
on public.authors (profile_id)
where profile_id is not null;

-- ============================================================================
-- 7. Final-admin protection (database-level backstop)
-- ============================================================================
--
-- Blocks revoking the 'admin' role from the final remaining administrator.
-- Non-admin assignments are never blocked. The admin UI also pre-checks, but
-- this trigger is authoritative even for paths that bypass the UI (SQL,
-- service_role, cascade deletes).

create or replace function public.prevent_removing_final_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_removed_is_admin boolean;
    v_remaining_admins integer;
begin
    -- Only enforce for 'admin' assignments.
    select exists (
        select 1
        from public.roles r
        where r.id = old.role_id
          and r.name = 'admin'
    )
    into v_removed_is_admin;

    if not v_removed_is_admin then
        return old;
    end if;

    -- Count admin assignments held by other users.
    select count(*)
    into v_remaining_admins
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where r.name = 'admin'
      and ur.user_id <> old.user_id;

    if v_remaining_admins = 0 then
        raise exception 'Cannot revoke the admin role from the final administrator.';
    end if;

    return old;
end;
$$;

revoke all on function public.prevent_removing_final_admin() from public;

create trigger trg_user_roles_prevent_final_admin
    before delete on public.user_roles
    for each row execute function public.prevent_removing_final_admin();