import { beforeEach, describe, expect, it, vi } from 'vitest'
import migration from '../../supabase/migrations/0092_registration_pending_legal_consent.sql?raw'
import { registerUser } from '../lib/user-auth'
import {
  clearPendingOAuthConsent,
  consumePendingOAuthConsent,
  stashPendingOAuthConsent,
} from '../lib/registration-pending'

const { signUpMock } = vi.hoisted(() => ({
  signUpMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    auth: {
      signUp: (...args: unknown[]) => signUpMock(...args),
      getUser: async () => ({ data: { user: null } }),
    },
    from: () => ({
      update: () => ({ eq: async () => ({ error: null }) }),
    }),
  },
}))

describe('registration consent persistence lifecycle', () => {
  beforeEach(() => {
    signUpMock.mockReset()
  })

  it('sends only an explicit acceptance flag with signup, never client versions', async () => {
    signUpMock.mockResolvedValue({
      data: {
        user: { id: 'user-1', email_confirmed_at: null },
        session: null,
      },
      error: null,
    })
    const result = await registerUser({
      email: 'user@example.com',
      password: 'StrongPass123!',
      displayName: 'User',
      legalConsentAccepted: true,
    })
    expect(result.ok).toBe(true)
    const options = signUpMock.mock.calls[0][0].options
    expect(options.data.legal_consent_accepted).toBe(true)
    expect(JSON.stringify(options.data)).not.toMatch(/terms_version|privacy_version/)
  })

  it('rejects registration without consent before creating an auth user', async () => {
    const result = await registerUser({
      email: 'user@example.com',
      password: 'StrongPass123!',
      displayName: 'User',
      legalConsentAccepted: false,
    })
    expect(result.ok).toBe(false)
    expect(signUpMock).not.toHaveBeenCalled()
  })

  it('captures a private pending snapshot at signup and never fails auth', () => {
    expect(migration).toMatch(/create table if not exists public\.legal_consent_pending/)
    expect(migration).toMatch(/user_id uuid primary key references auth\.users/)
    expect(migration).toMatch(/alter table public\.legal_consent_pending enable row level security/)
    expect(migration).toMatch(
      /revoke all on table public\.legal_consent_pending from public, anon, authenticated/,
    )
    expect(migration).toMatch(/after insert on auth\.users/)
    expect(migration).toContain("new.raw_user_meta_data ->> 'legal_consent_accepted'")
    expect(migration).toContain('exception when others then')
    expect(migration).toContain('return new;')
    expect(migration).not.toMatch(/grant .* on table public\.legal_consent_pending/i)
    expect(migration).not.toMatch(/grant .* to service_role/i)
  })

  it('snapshots database versions, not client values, and binds completion to auth.uid', () => {
    expect(migration).toMatch(/select version into v_terms[\s\S]*from public\.legal_consent_versions/)
    expect(migration).toMatch(/select version into v_privacy[\s\S]*from public\.legal_consent_versions/)
    expect(migration).toContain('v_pending.terms_version <> v_terms')
    expect(migration).toContain('v_pending.privacy_version <> v_privacy')
    expect(migration).toContain('v_user_id uuid := auth.uid()')
    expect(migration).toContain('perform public.apply_pending_legal_consents(v_user_id)')
    expect(migration).toContain('if v_is_admin then')
    expect(migration).toMatch(
      /revoke all on function public\.apply_pending_legal_consents\(uuid\) from public, anon, authenticated/,
    )
  })

  it('promotes pending consent in get_legal_consent_status for first login', () => {
    expect(migration).toMatch(/create or replace function public\.get_legal_consent_status\(\)/)
    expect(migration).toContain('perform public.apply_pending_legal_consents(v_user_id)')
    expect(migration).toMatch(
      /grant execute on function public\.get_legal_consent_status\(\) to authenticated/,
    )
  })

  it('consumes a short-lived OAuth consent marker once', () => {
    clearPendingOAuthConsent()
    stashPendingOAuthConsent()
    expect(consumePendingOAuthConsent()).toBe(true)
    expect(consumePendingOAuthConsent()).toBe(false)
  })

  it('rejects an expired OAuth consent marker', () => {
    sessionStorage.setItem('tv_pending_oauth_legal_consent', String(Date.now() - 11 * 60 * 1000))
    expect(consumePendingOAuthConsent()).toBe(false)
    expect(sessionStorage.getItem('tv_pending_oauth_legal_consent')).toBeNull()
  })
})
