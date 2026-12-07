-- ============================================================================
-- 0081_account_deletion_and_profile_fields.sql
--
-- Account deletion (regular users only, 15-day grace) + extended profile
-- fields required at registration (gender, country, date_of_birth).
--
-- Security goals:
--   * Admin accounts are NEVER deletable (trusted server-side role check via
--     public.is_admin(); no client-supplied role/status trusted).
--   * Pending deletion is cancelled only by a real sign-in (auth.users.last_sign_in_at
--     transition), handled server-side in a trigger.
--   * Permanent deletion removes the auth user (cascades to profile/data) and
--     records a keyed HMAC of the normalized email in a denylist so the address
--     can never register again. The raw email is NOT retained in the denylist.
--   * HMAC key lives in a private table with NO grants to anon/authenticated.
--   * Registration is blocked server-side (BEFORE INSERT on auth.users) when
--     the normalized email is denylisted.
--   * Processing is idempotent and safe against repeated execution.
--   * Permanent deletion runs inside PostgreSQL via pg_cron (hourly). No
--     webhook, no Edge Function secret, and no secret value is stored here.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profile fields
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists gender text,
  add column if not exists country_code text,
  add column if not exists date_of_birth date,
  add column if not exists account_status text not null default 'active',
  add column if not exists deletion_requested_at timestamptz,
  add column if not exists deletion_scheduled_for timestamptz,
  add column if not exists registration_completed_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_gender_check') then
    alter table public.profiles
      add constraint profiles_gender_check
      check (gender is null or gender in ('male', 'female', 'prefer_not_to_say'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'profiles_country_code_check') then
    alter table public.profiles
      add constraint profiles_country_code_check
      check (country_code is null or country_code ~ '^[A-Z]{2}$');
  end if;

  -- DOB future/min-age validation is enforced server-side in
  -- complete_user_registration() (and client-side). A CHECK using current_date
  -- is not immutable in PostgreSQL, so it is intentionally not used.

  if not exists (select 1 from pg_constraint where conname = 'profiles_account_status_check') then
    alter table public.profiles
      add constraint profiles_account_status_check
      check (account_status in ('active', 'pending_deletion'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'profiles_deletion_state_check') then
    alter table public.profiles
      add constraint profiles_deletion_state_check
      check (
        (account_status = 'active' and deletion_requested_at is null and deletion_scheduled_for is null)
        or
        (account_status = 'pending_deletion' and deletion_requested_at is not null and deletion_scheduled_for is not null)
      );
  end if;
end $$;

create index if not exists profiles_pending_deletion_due_idx
  on public.profiles (deletion_scheduled_for)
  where account_status = 'pending_deletion';

-- Grandfather existing accounts as registration-completed so this rollout does
-- not lock out users created before the new required fields existed.
update public.profiles
set registration_completed_at = coalesce(registration_completed_at, created_at, now())
where registration_completed_at is null;

-- ---------------------------------------------------------------------------
-- Private settings (HMAC key). No grants to anon/authenticated.
-- ---------------------------------------------------------------------------
create table if not exists public.app_private_settings (
  key text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

revoke all on table public.app_private_settings from public;
revoke all on table public.app_private_settings from anon;
revoke all on table public.app_private_settings from authenticated;

alter table public.app_private_settings enable row level security;
-- No policies: no client-role access.

insert into public.app_private_settings (key, value)
values ('account_email_hmac_key', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Denylist of permanently deleted emails (HMAC only, no raw email).
-- ---------------------------------------------------------------------------
create table if not exists public.deleted_account_emails (
  email_hash text primary key,
  deleted_at timestamptz not null default now()
);

revoke all on table public.deleted_account_emails from public;
revoke all on table public.deleted_account_emails from anon;
revoke all on table public.deleted_account_emails from authenticated;

alter table public.deleted_account_emails enable row level security;
-- No policies: inaccessible to client roles.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.normalize_account_email(p_email text)
returns text
language sql
immutable
strict
set search_path = ''
as $$
  select lower(trim(p_email));
$$;

revoke all on function public.normalize_account_email(text) from public;
grant execute on function public.normalize_account_email(text) to authenticated;

create or replace function public.account_email_hash(p_email text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_key text;
  v_normalized text;
begin
  v_normalized := public.normalize_account_email(p_email);
  if v_normalized is null or v_normalized = '' then
    return null;
  end if;

  select s.value into v_key
  from public.app_private_settings s
  where s.key = 'account_email_hmac_key';

  if v_key is null or v_key = '' then
    raise exception 'Account deletion configuration is missing.';
  end if;

  return encode(extensions.hmac(convert_to(v_normalized, 'UTF8'), convert_to(v_key, 'UTF8'), 'sha256'), 'hex');
end;
$$;

revoke all on function public.account_email_hash(text) from public;

create or replace function public.is_email_registration_blocked(p_email text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  v_hash := public.account_email_hash(p_email);
  if v_hash is null then
    return false;
  end if;
  return exists (
    select 1 from public.deleted_account_emails d where d.email_hash = v_hash
  );
end;
$$;

revoke all on function public.is_email_registration_blocked(text) from public;

-- ---------------------------------------------------------------------------
-- Block re-registration of permanently deleted emails (server-side).
-- ---------------------------------------------------------------------------
create or replace function public.prevent_deleted_email_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null and public.is_email_registration_blocked(new.email) then
    raise exception 'This email address cannot be used to create a new account.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_deleted_email_registration() from public;

drop trigger if exists trg_auth_users_block_deleted_email on auth.users;
create trigger trg_auth_users_block_deleted_email
  before insert on auth.users
  for each row execute function public.prevent_deleted_email_registration();

-- Also block email changes to a denylisted address (defense in depth).
drop trigger if exists trg_auth_users_block_deleted_email_update on auth.users;
create trigger trg_auth_users_block_deleted_email_update
  before update of email on auth.users
  for each row
  when (new.email is distinct from old.email)
  execute function public.prevent_deleted_email_registration();

-- ---------------------------------------------------------------------------
-- Complete registration profile (server-side validation; only path for new fields)
-- ---------------------------------------------------------------------------
create or replace function public.complete_user_registration(
  p_display_name text,
  p_gender text,
  p_country_code text,
  p_date_of_birth date,
  p_avatar_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_dob date := p_date_of_birth;
  v_age int;
  v_country text := upper(trim(coalesce(p_country_code, '')));
  v_gender text := trim(coalesce(p_gender, ''));
  v_avatar text := trim(coalesce(p_avatar_url, ''));
  v_name text := nullif(trim(coalesce(p_display_name, '')), '');
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if v_name is null or char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'Invalid display name.';
  end if;

  if v_gender not in ('male', 'female', 'prefer_not_to_say') then
    raise exception 'Invalid gender.';
  end if;

  if v_country !~ '^[A-Z]{2}$' then
    raise exception 'Invalid country code.';
  end if;

  if v_dob is null then
    raise exception 'Date of birth is required.';
  end if;
  if v_dob > current_date then
    raise exception 'Date of birth cannot be in the future.';
  end if;

  v_age := date_part('year', age(current_date, v_dob));
  if v_age < 13 then
    raise exception 'You must be at least 13 years old to register.';
  end if;

  if v_avatar = '' then
    raise exception 'Profile picture is required.';
  end if;
  -- Avatar must be an object path inside the caller's own avatars folder.
  if position('..' in v_avatar) > 0 or position(chr(92) in v_avatar) > 0
     or not (v_avatar like v_uid::text || '/%') then
    raise exception 'Invalid profile picture.';
  end if;

  update public.profiles p
  set display_name = v_name,
      gender = v_gender,
      country_code = v_country,
      date_of_birth = v_dob,
      avatar_url = v_avatar,
      registration_completed_at = coalesce(p.registration_completed_at, now()),
      updated_at = now()
  where p.id = v_uid;

  if not found then
    raise exception 'Profile not found.';
  end if;
end;
$$;

revoke all on function public.complete_user_registration(text, text, text, date, text) from public;
grant execute on function public.complete_user_registration(text, text, text, date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Account deletion request / cancel (regular users only)
-- ---------------------------------------------------------------------------
create or replace function public.request_account_deletion()
returns table (account_status text, deletion_requested_at timestamptz, deletion_scheduled_for timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_now timestamptz := now();
  v_scheduled timestamptz := now() + interval '15 days';
  v_profile public.profiles%rowtype;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if public.is_admin() then
    raise exception 'Administrator accounts cannot be deleted.' using errcode = '42501';
  end if;

  select * into v_profile
  from public.profiles p
  where p.id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found.' using errcode = 'P0002';
  end if;

  if v_profile.account_status = 'pending_deletion' then
    return query
      select v_profile.account_status, v_profile.deletion_requested_at, v_profile.deletion_scheduled_for;
    return;
  end if;

  update public.profiles p
  set account_status = 'pending_deletion',
      deletion_requested_at = v_now,
      deletion_scheduled_for = v_scheduled,
      updated_at = v_now
  where p.id = v_uid
  returning p.account_status, p.deletion_requested_at, p.deletion_scheduled_for
  into account_status, deletion_requested_at, deletion_scheduled_for;

  return next;
end;
$$;

revoke all on function public.request_account_deletion() from public;
grant execute on function public.request_account_deletion() to authenticated;

create or replace function public.cancel_account_deletion()
returns table (account_status text, deletion_requested_at timestamptz, deletion_scheduled_for timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_now timestamptz := now();
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  update public.profiles p
  set account_status = 'active',
      deletion_requested_at = null,
      deletion_scheduled_for = null,
      updated_at = v_now
  where p.id = v_uid
  returning p.account_status, p.deletion_requested_at, p.deletion_scheduled_for
  into account_status, deletion_requested_at, deletion_scheduled_for;

  if not found then
    account_status := 'active';
    deletion_requested_at := null;
    deletion_scheduled_for := null;
    return next;
    return;
  end if;

  return next;
end;
$$;

revoke all on function public.cancel_account_deletion() from public;
grant execute on function public.cancel_account_deletion() to authenticated;

-- ---------------------------------------------------------------------------
-- Cancel pending deletion on real sign-in (server-side).
-- ---------------------------------------------------------------------------
create or replace function public.cancel_pending_deletion_on_sign_in()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.last_sign_in_at is distinct from old.last_sign_in_at
     and new.last_sign_in_at is not null then
    update public.profiles p
    set account_status = 'active',
        deletion_requested_at = null,
        deletion_scheduled_for = null,
        updated_at = now()
    where p.id = new.id
      and p.account_status = 'pending_deletion';
  end if;
  return new;
end;
$$;

revoke all on function public.cancel_pending_deletion_on_sign_in() from public;

drop trigger if exists trg_auth_users_cancel_pending_deletion on auth.users;
create trigger trg_auth_users_cancel_pending_deletion
  after update of last_sign_in_at on auth.users
  for each row execute function public.cancel_pending_deletion_on_sign_in();

-- ---------------------------------------------------------------------------
-- Permanent deletion processing (idempotent). Deletes due, non-admin users.
-- ---------------------------------------------------------------------------
create or replace function public.process_expired_account_deletions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_hash text;
  v_count integer := 0;
begin
  for r in
    select p.id,
           coalesce(u.email, p.email) as email
    from public.profiles p
    left join auth.users u on u.id = p.id
    where p.account_status = 'pending_deletion'
      and p.deletion_scheduled_for is not null
      and p.deletion_scheduled_for <= now()
    order by p.deletion_scheduled_for asc
    for update of p skip locked
  loop
    -- Never delete admins, even if somehow marked.
    if exists (
      select 1
      from public.user_roles ur
      join public.roles ro on ro.id = ur.role_id
      where ur.user_id = r.id and ro.name = 'admin'
    ) then
      update public.profiles p
      set account_status = 'active',
          deletion_requested_at = null,
          deletion_scheduled_for = null,
          updated_at = now()
      where p.id = r.id;
      continue;
    end if;

    v_hash := public.account_email_hash(r.email);
    if v_hash is not null then
      insert into public.deleted_account_emails (email_hash, deleted_at)
      values (v_hash, now())
      on conflict (email_hash) do nothing;
    end if;

    -- Remove avatar objects owned by this user. Safe if absent.
    delete from storage.objects o
    where o.bucket_id = 'avatars'
      and (o.name like r.id::text || '/%' or o.owner_id = r.id::text);

    -- Deleting auth user cascades to profile and dependent rows.
    delete from auth.users u where u.id = r.id;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.process_expired_account_deletions() from public;
-- No client grant. Intended for scheduler/service-role invocation.

-- ---------------------------------------------------------------------------
-- Schedule hourly permanent-deletion processing inside PostgreSQL (pg_cron).
-- No secrets/URLs/webhook tokens are stored. Idempotent.
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron;

do $$
declare
  v_job_name constant text := 'process-expired-account-deletions';
  v_jobid bigint;
begin
  for v_jobid in select jobid from cron.job where jobname = v_job_name loop
    perform cron.unschedule(v_jobid);
  end loop;

  perform cron.schedule(
    v_job_name,
    '0 * * * *',
    $job$select public.process_expired_account_deletions();$job$
  );
end;
$$;

