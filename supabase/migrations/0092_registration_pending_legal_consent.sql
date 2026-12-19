-- 0092_registration_pending_legal_consent.sql
-- Persist signup legal consent across email confirmation and OAuth without
-- trusting client-supplied versions.
--
-- Both tables are private/internal: clients never read or write them directly.
-- The signup request carries only an explicit boolean acceptance flag in auth
-- metadata. The auth insert trigger snapshots the database-defined current
-- document versions into legal_consent_pending for that exact new user; the
-- versions never come from the client. The first authenticated status check
-- promotes the pending row into legal_consents only when the snapshotted
-- versions still match the current versions. The trigger is AFTER INSERT and
-- never raises, so it cannot block OAuth or email confirmation.
begin;

create table if not exists public.legal_consent_pending (
  user_id uuid primary key references auth.users (id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  accepted_at timestamptz not null default now()
);

alter table public.legal_consent_pending enable row level security;
revoke all on table public.legal_consent_pending from public, anon, authenticated;

comment on table public.legal_consent_pending is
  'Private/internal pending consent snapshot captured at signup; promoted after authentication.';

create or replace function public.capture_registration_legal_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_terms text;
  v_privacy text;
begin
  if coalesce(new.raw_user_meta_data ->> 'legal_consent_accepted', '') <> 'true' then
    return new;
  end if;

  select version into v_terms
  from public.legal_consent_versions where document_type = 'terms';
  select version into v_privacy
  from public.legal_consent_versions where document_type = 'privacy';

  if v_terms is null or v_privacy is null then
    return new;
  end if;

  insert into public.legal_consent_pending (user_id, terms_version, privacy_version, accepted_at)
  values (new.id, v_terms, v_privacy, now())
  on conflict (user_id) do nothing;

  return new;
exception when others then
  return new;
end;
$$;

revoke all on function public.capture_registration_legal_consent() from public;

drop trigger if exists auth_users_capture_legal_consent on auth.users;
create trigger auth_users_capture_legal_consent
  after insert on auth.users
  for each row execute function public.capture_registration_legal_consent();

create or replace function public.apply_pending_legal_consents(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pending public.legal_consent_pending%rowtype;
  v_terms text;
  v_privacy text;
  v_is_admin boolean;
begin
  if p_user_id is null then
    return;
  end if;

  select * into v_pending
  from public.legal_consent_pending
  where user_id = p_user_id
  for update;
  if not found then
    return;
  end if;

  delete from public.legal_consent_pending where user_id = p_user_id;

  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_user_id and r.name = 'admin'
  ) into v_is_admin;
  if v_is_admin then
    return;
  end if;

  select version into v_terms
  from public.legal_consent_versions where document_type = 'terms';
  select version into v_privacy
  from public.legal_consent_versions where document_type = 'privacy';

  if v_terms is null or v_privacy is null
    or v_pending.terms_version <> v_terms
    or v_pending.privacy_version <> v_privacy then
    return;
  end if;

  insert into public.legal_consents (user_id, document_type, version, accepted_at)
  values
    (p_user_id, 'terms', v_pending.terms_version, v_pending.accepted_at),
    (p_user_id, 'privacy', v_pending.privacy_version, v_pending.accepted_at)
  on conflict (user_id, document_type) do update
  set version = excluded.version,
      accepted_at = excluded.accepted_at;
end;
$$;

revoke all on function public.apply_pending_legal_consents(uuid) from public, anon, authenticated;

create or replace function public.get_legal_consent_status()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_terms_required text;
  v_privacy_required text;
  v_terms_accepted text;
  v_privacy_accepted text;
  v_is_admin boolean := false;
begin
  if v_user_id is null then
    raise exception 'legal_consent_login_required';
  end if;

  select version into v_terms_required
  from public.legal_consent_versions where document_type = 'terms';
  select version into v_privacy_required
  from public.legal_consent_versions where document_type = 'privacy';
  if v_terms_required is null or v_privacy_required is null then
    raise exception 'legal_consent_configuration_missing';
  end if;

  perform public.apply_pending_legal_consents(v_user_id);

  select coalesce(public.is_admin(), false) into v_is_admin;

  select version into v_terms_accepted
  from public.legal_consents
  where user_id = v_user_id and document_type = 'terms';
  select version into v_privacy_accepted
  from public.legal_consents
  where user_id = v_user_id and document_type = 'privacy';

  return jsonb_build_object(
    'terms_required', v_terms_required,
    'privacy_required', v_privacy_required,
    'terms_accepted', v_terms_accepted,
    'privacy_accepted', v_privacy_accepted,
    'consent_current',
      case
        when v_is_admin then true
        else v_terms_accepted is not null
          and v_terms_accepted = v_terms_required
          and v_privacy_accepted is not null
          and v_privacy_accepted = v_privacy_required
      end,
    'is_admin', v_is_admin
  );
end;
$$;

revoke all on function public.get_legal_consent_status() from public;
grant execute on function public.get_legal_consent_status() to authenticated;

comment on function public.capture_registration_legal_consent() is
  'Snapshots database-defined legal versions at signup when legal_consent_accepted metadata is true; never fails a signup.';
comment on function public.apply_pending_legal_consents(uuid) is
  'Internal helper that promotes a valid pending signup consent snapshot into legal_consents.';
comment on function public.get_legal_consent_status() is
  'Returns required and accepted legal versions plus consent_current for the authenticated user; completes valid pending signup consent; admins are exempt.';

commit;
