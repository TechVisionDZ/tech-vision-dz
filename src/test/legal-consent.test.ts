import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  LEGAL_CONSENT_DOCUMENTS,
  acceptLegalConsents,
  getLegalConsentStatus,
  isConsentCurrent,
  type LegalConsentStatus,
} from '../lib/legal-consent'

const { rpcMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}))

const current = {
  terms_required: '2026-10-29',
  privacy_required: '2026-12-12',
  terms_accepted: '2026-10-29',
  privacy_accepted: '2026-12-12',
  consent_current: true,
  is_admin: false,
}

function status(overrides: Partial<LegalConsentStatus> = {}): LegalConsentStatus {
  return {
    termsRequired: '2026-10-29',
    privacyRequired: '2026-12-12',
    termsAccepted: '2026-10-29',
    privacyAccepted: '2026-12-12',
    consentCurrent: true,
    isAdmin: false,
    ...overrides,
  }
}

describe('legal consent client', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('uses the database RPC as the only source of consent truth', async () => {
    rpcMock.mockResolvedValue({ data: current, error: null })
    const result = await getLegalConsentStatus()
    expect(rpcMock).toHaveBeenCalledWith('get_legal_consent_status')
    expect(result.ok).toBe(true)
    expect(result.status).toEqual(status())
  })

  it('fails closed when the status RPC returns an error', async () => {
    rpcMock.mockResolvedValue({ data: current, error: { message: 'rpc down' } })
    const result = await getLegalConsentStatus()
    expect(result.ok).toBe(false)
    expect(result.status).toBeNull()
    expect(result.error).toBe('rpc down')
  })

  it('fails closed when the RPC payload is malformed', async () => {
    rpcMock.mockResolvedValue({ data: { terms_required: 42 }, error: null })
    const result = await getLegalConsentStatus()
    expect(result.ok).toBe(false)
    expect(result.status).toBeNull()
  })

  it('fails closed when the status RPC throws', async () => {
    rpcMock.mockRejectedValue(new Error('network failure'))
    const result = await getLegalConsentStatus()
    expect(result.ok).toBe(false)
    expect(result.status).toBeNull()
    expect(result.error).toBe('network failure')
  })

  it('does not treat a client-provided consent_current as sufficient without versions', async () => {
    rpcMock.mockResolvedValue({
      data: { consent_current: true, is_admin: false },
      error: null,
    })
    const result = await getLegalConsentStatus()
    expect(result.ok).toBe(false)
  })

  it('records acceptance through the accept RPC and parses the authoritative result', async () => {
    rpcMock.mockResolvedValue({ data: current, error: null })
    const result = await acceptLegalConsents()
    expect(rpcMock).toHaveBeenCalledWith('accept_legal_consents')
    expect(result.ok).toBe(true)
    expect(result.status?.termsAccepted).toBe('2026-10-29')
    expect(result.status?.privacyAccepted).toBe('2026-12-12')
  })

  it('fails closed when saving consent fails', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'write denied' } })
    const result = await acceptLegalConsents()
    expect(result.ok).toBe(false)
    expect(result.status).toBeNull()
    expect(result.error).toBe('write denied')
  })

  it('keeps independent terms and privacy versions and document links', () => {
    expect(LEGAL_CONSENT_DOCUMENTS).toEqual({
      terms: { path: '/terms', version: '2026-10-29' },
      privacy: { path: '/privacy-policy', version: '2026-12-12' },
    })
  })
})

describe('isConsentCurrent', () => {
  it('accepts a user who accepted both current versions', () => {
    expect(isConsentCurrent(status())).toBe(true)
  })

  it('rejects a stale terms acceptance', () => {
    expect(isConsentCurrent(status({ termsAccepted: '2020-01-01' }))).toBe(false)
  })

  it('rejects a stale privacy acceptance', () => {
    expect(isConsentCurrent(status({ privacyAccepted: '2020-01-01' }))).toBe(false)
  })

  it('rejects a user missing either acceptance', () => {
    expect(isConsentCurrent(status({ termsAccepted: null }))).toBe(false)
    expect(isConsentCurrent(status({ privacyAccepted: null }))).toBe(false)
  })

  it('exempts admins regardless of consent rows', () => {
    expect(
      isConsentCurrent(status({ isAdmin: true, termsAccepted: null, privacyAccepted: null })),
    ).toBe(true)
  })
})
