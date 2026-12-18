-- 0090_legal_consent.sql
-- Mandatory, versioned acceptance of the Terms of Service and Privacy Policy.
--
-- Both tables are private/internal: clients never read or write them directly.
-- The versions are stored in the database (not inferred from client metadata),
-- and the only client access is through the two SECURITY DEFINER RPCs below.
-- No trigger on auth.users is added, so OAuth sign-up and email confirmation
-- keep their existing behavior. Accounts created before consent can be gated
-- after authentication by the account layout instead.
begin;

create table if not exists public.legal_consent_versions (
  document_type text primary key check (document_type in ('terms', 'privacy')),
  version text not null check (char_length(version) between 1 and 40),
  effective_at timestamptz not null default now()
);

alter table public.legal_consent_versions enable row level security;
revoke all on table public.legal_consent_versions from public, anon, authenticated;

create table if not exists public.legal_consents (
  user_id uuid not null references auth.users (id) on delete cascade,
  document_type text not null check (document_type in ('terms', 'privacy')),
  version text not null check (char_length(version) between 1 and 40),
  accepted_at timestamptz not null default now(),
  primary key (user_id, document_type)
);

alter table public.legal_consents enable row level security;
revoke all on table public.legal_consents from public, anon, authenticated;

-- Versions match the dates already displayed on /terms and /privacy-policy.
-- Updating either value here is what triggers a new consent requirement.
insert into public.legal_consent_versions (document_type, version)
values ('terms', '2026-10-29'), ('privacy', '2026-12-12')
on conflict (document_type) do nothing;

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

  -- Admin accounts are exempt: never create consent rows for them.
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

  return public.get_legal_consent_status();
end;
$$;

revoke all on function public.get_legal_consent_status() from public;
revoke all on function public.accept_legal_consents() from public;
grant execute on function public.get_legal_consent_status() to authenticated;
grant execute on function public.accept_legal_consents() to authenticated;

comment on table public.legal_consent_versions is
  'Private/internal version registry for legal documents; updated through migrations only.';
comment on table public.legal_consents is
  'Private/internal record of accepted legal document versions per user.';
comment on function public.get_legal_consent_status() is
  'Returns required and accepted legal versions plus consent_current for the authenticated user; admins are exempt.';
comment on function public.accept_legal_consents() is
  'Records acceptance of the database-defined current legal versions for the authenticated non-admin user.';

commit;
