import { describe, expect, it } from 'vitest'
import migration from '../../supabase/migrations/0090_legal_consent.sql?raw'

describe('0090 legal consent migration', () => {
  it('stores user, document type, version and acceptance timestamp', () => {
    expect(migration).toMatch(/create table if not exists public\.legal_consents/)
    expect(migration).toMatch(/user_id uuid not null references auth\.users/)
    expect(migration).toMatch(/document_type text not null check/)
    expect(migration).toMatch(/version text not null check/)
    expect(migration).toMatch(/accepted_at timestamptz not null default now\(\)/)
    expect(migration).toMatch(/primary key \(user_id, document_type\)/)
  })

  it('keeps independent versioned documents in a private registry', () => {
    expect(migration).toMatch(/create table if not exists public\.legal_consent_versions/)
    expect(migration).toMatch(/document_type text primary key check/)
    expect(migration).toContain("('terms', '2026-10-29')")
    expect(migration).toContain("('privacy', '2026-12-12')")
    expect(migration).toContain('on conflict (document_type) do nothing')
  })

  it('enables RLS and gives anon and authenticated no direct table access', () => {
    expect(migration).toMatch(/alter table public\.legal_consent_versions enable row level security/)
    expect(migration).toMatch(/alter table public\.legal_consents enable row level security/)
    expect(migration).toMatch(
      /revoke all on table public\.legal_consent_versions from public, anon, authenticated/,
    )
    expect(migration).toMatch(
      /revoke all on table public\.legal_consents from public, anon, authenticated/,
    )
    expect(migration).not.toMatch(/grant .* on table public\.legal_consents to anon/i)
    expect(migration).not.toMatch(/grant .* on table public\.legal_consent_versions to anon/i)
  })

  it('exposes only the two status and acceptance RPCs to authenticated users', () => {
    expect(migration).toMatch(/create or replace function public\.get_legal_consent_status/)
    expect(migration).toMatch(/create or replace function public\.accept_legal_consents/)
    expect(migration).toMatch(
      /grant execute on function public\.get_legal_consent_status\(\) to authenticated/,
    )
    expect(migration).toMatch(
      /grant execute on function public\.accept_legal_consents\(\) to authenticated/,
    )
    expect(migration).not.toMatch(/grant execute .*legal_consent.* to anon/i)
    expect(migration).toMatch(/revoke all on function public\.get_legal_consent_status\(\) from public/)
    expect(migration).toMatch(/revoke all on function public\.accept_legal_consents\(\) from public/)
  })

  it('reads versions from the database and checks the stored rows', () => {
    expect(migration).toMatch(/select version into v_terms_required/)
    expect(migration).toMatch(/select version into v_privacy_required/)
    expect(migration).toMatch(/legal_consent_configuration_missing/)
    expect(migration).toContain("where user_id = v_user_id and document_type = 'terms'")
    expect(migration).toContain("where user_id = v_user_id and document_type = 'privacy'")
  })

  it('fails closed for guests and exempts admins from consent and deletion rows', () => {
    expect(migration).toContain('legal_consent_login_required')
    expect(migration).toContain('if coalesce(public.is_admin(), false) then')
    expect(migration).toContain('return public.get_legal_consent_status()')
    expect(migration).toContain('when v_is_admin then true')
  })

  it('does not add an auth trigger that could break OAuth or email confirmation', () => {
    expect(migration).not.toMatch(/create trigger .* on auth\.users/i)
    expect(migration).not.toMatch(/create or replace function public\.handle_new_user/i)
  })

  it('does not embed a service-role credential or grant bypass', () => {
    expect(migration.toLowerCase()).not.toContain('service_role key')
    expect(migration).not.toMatch(/grant .* to service_role/i)
  })
})
