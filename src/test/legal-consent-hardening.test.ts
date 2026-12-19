import { describe, expect, it } from 'vitest'
import migration from '../../supabase/migrations/0095_harden_legal_consent_persistence.sql?raw'

describe('0095 legal consent persistence hardening migration', () => {
  it('cleans up the pending consent row after acceptance is recorded (scenario 11)', () => {
    expect(migration).toMatch(/create or replace function public\.accept_legal_consents\(\)/)
    expect(migration).toMatch(
      /on conflict \(user_id, document_type\) do update[\s\S]*delete from public\.legal_consent_pending where user_id = v_user_id;/,
    )
    expect(migration).toContain('greatest(public.legal_consents.accepted_at, excluded.accepted_at)')
  })

  it('requires legal_consent_accepted to be JSON boolean true (scenario 12)', () => {
    expect(migration).toContain(
      "if (new.raw_user_meta_data -> 'legal_consent_accepted') is distinct from 'true'::jsonb then",
    )
    expect(migration).not.toMatch(/raw_user_meta_data\s*->>\s*'legal_consent_accepted'/)
  })

  it('preserves email and OAuth consent workflows (scenario 13)', () => {
    expect(migration).toMatch(/create or replace function public\.capture_registration_legal_consent\(\)/)
    expect(migration).toMatch(/create or replace function public\.apply_pending_legal_consents\(p_user_id uuid\)/)
    expect(migration).toMatch(/create or replace function public\.get_legal_consent_status\(\)/)
    expect(migration).toMatch(/create or replace function public\.accept_legal_consents\(\)/)
    expect(migration).toContain('perform public.apply_pending_legal_consents(v_user_id)')
    expect(migration).toContain('grant execute on function public.get_legal_consent_status() to authenticated')
    expect(migration).toContain('grant execute on function public.accept_legal_consents() to authenticated')
    expect(migration).toContain("if coalesce(public.is_admin(), false) then")
  })

  it('revokes client-role execution explicitly while preserving authenticated RPC access', () => {
    expect(migration).toContain(
      'revoke all on table public.legal_consent_versions from public, anon, authenticated;',
    )
    expect(migration).toContain(
      'revoke all on table public.legal_consents from public, anon, authenticated;',
    )
    expect(migration).toContain(
      'revoke all on table public.legal_consent_pending from public, anon, authenticated;',
    )
    for (const signature of [
      'public.capture_registration_legal_consent()',
      'public.apply_pending_legal_consents(uuid)',
      'public.get_legal_consent_status()',
      'public.accept_legal_consents()',
    ]) {
      expect(migration).toContain(
        `revoke all on function ${signature} from public, anon, authenticated;`,
      )
    }
    expect(migration).not.toMatch(/grant execute on function public\.(capture_registration|apply_pending)/i)
    expect(migration).not.toMatch(/grant execute on function public\.(get_legal_consent_status|accept_legal_consents)\(\) to anon/i)
  })
})
