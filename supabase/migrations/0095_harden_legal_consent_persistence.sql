-- 0095_harden_legal_consent_persistence.sql
-- Forward-only hardening for 0090/0092:
--   1. accept_legal_consents() cleans up the pending signup snapshot.
--   2. Pending promotion never replaces a newer acceptance timestamp.
--   3. Signup consent requires a JSON boolean true, not the string "true".
--   4. Function and table privileges are revoked explicitly from all client roles.
begin;

revoke all on table public.legal_consent_versions from public, anon, authenticated;
revoke all on table public.legal_consents from public, anon, authenticated;
revoke all on table public.legal_consent_pending from public, anon, authenticated;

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
  if (new.raw_user_meta_data -> 'legal_consent_accepted') is distinct from 'true'::jsonb then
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
      accepted_at = greatest(public.legal_consents.accepted_at, excluded.accepted_at);
end;
$$;

create or replace function public.accept_legal_consents()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_terms_required text;
  v_privacy_required text;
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

  if coalesce(public.is_admin(), false) then
    return public.get_legal_consent_status();
  end if;

  insert into public.legal_consents (user_id, document_type, version, accepted_at)
  values
    (v_user_id, 'terms', v_terms_required, now()),
    (v_user_id, 'privacy', v_privacy_required, now())
  on conflict (user_id, document_type) do update
  set version = excluded.version,
      accepted_at = excluded.accepted_at;

  delete from public.legal_consent_pending where user_id = v_user_id;

  return public.get_legal_consent_status();
end;
$$;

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

revoke all on function public.capture_registration_legal_consent() from public, anon, authenticated;
revoke all on function public.apply_pending_legal_consents(uuid) from public, anon, authenticated;
revoke all on function public.get_legal_consent_status() from public, anon, authenticated;
revoke all on function public.accept_legal_consents() from public, anon, authenticated;
grant execute on function public.get_legal_consent_status() to authenticated;
grant execute on function public.accept_legal_consents() to authenticated;

comment on function public.capture_registration_legal_consent() is
  'Snapshots database-defined legal versions at signup only when legal_consent_accepted is JSON boolean true; never fails a signup.';
comment on function public.apply_pending_legal_consents(uuid) is
  'Internal helper that promotes a valid pending signup consent snapshot into legal_consents without overwriting a newer acceptance timestamp.';
comment on function public.accept_legal_consents() is
  'Records acceptance of the database-defined current legal versions for the authenticated non-admin user and removes any pending signup snapshot.';

commit;
