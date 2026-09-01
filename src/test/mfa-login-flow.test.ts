import { beforeEach, describe, expect, it, vi } from 'vitest'

// Fully mock the Supabase client so verifyLoginMfaCode (the login-time MFA
// step-up) can be exercised end-to-end without a backend.
const { listFactorsMock, challengeMock, verifyMock, aalMock, getUserMock } =
  vi.hoisted(() => ({
    listFactorsMock: vi.fn(),
    challengeMock: vi.fn(),
    verifyMock: vi.fn(),
    aalMock: vi.fn(),
    getUserMock: vi.fn(),
  }))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: (...args: unknown[]) => getUserMock(...args),
      mfa: {
        listFactors: (...args: unknown[]) => listFactorsMock(...args),
        challenge: (...args: unknown[]) => challengeMock(...args),
        verify: (...args: unknown[]) => verifyMock(...args),
        getAuthenticatorAssuranceLevel: (...args: unknown[]) =>
          aalMock(...args),
      },
    },
    rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
  },
}))

import { verifyLoginMfaCode } from '../lib/user-auth'

const verifiedFactor = { id: 'factor-1', factor_type: 'totp', status: 'verified' }

beforeEach(() => {
  vi.clearAllMocks()
  getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
  listFactorsMock.mockResolvedValue({ data: { all: [verifiedFactor] }, error: null })
})

describe('verifyLoginMfaCode (Supabase MFA login step-up)', () => {
  it('rejects a code when there is no signed-in user', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } })
    const result = await verifyLoginMfaCode('123456')
    expect(result.ok).toBe(false)
    expect(listFactorsMock).not.toHaveBeenCalled()
  })

  it('rejects when no verified TOTP factor exists', async () => {
    listFactorsMock.mockResolvedValue({ data: { all: [] }, error: null })
    const result = await verifyLoginMfaCode('123456')
    expect(result.ok).toBe(false)
    expect(challengeMock).not.toHaveBeenCalled()
  })

  it('rejects when the challenge call fails (e.g. expired challenge)', async () => {
    challengeMock.mockResolvedValue({ data: null, error: { message: 'challenge expired' } })
    const result = await verifyLoginMfaCode('123456')
    expect(result.ok).toBe(false)
    expect(verifyMock).not.toHaveBeenCalled()
  })

  it('rejects an invalid TOTP code', async () => {
    challengeMock.mockResolvedValue({ data: { id: 'challenge-1' }, error: null })
    verifyMock.mockResolvedValue({ data: null, error: { message: 'Invalid TOTP code entered' } })
    const result = await verifyLoginMfaCode('000000')
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/Invalid/)
  })

  it('rejects a verifiable code if the session does NOT reach AAL2', async () => {
    challengeMock.mockResolvedValue({ data: { id: 'challenge-1' }, error: null })
    verifyMock.mockResolvedValue({ data: { id: 'factor-1' }, error: null })
    aalMock.mockResolvedValue({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null })
    const result = await verifyLoginMfaCode('123456')
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/مستوى الأمان/)
  })

  it('handles a network error on the AAL confirmation', async () => {
    challengeMock.mockResolvedValue({ data: { id: 'challenge-1' }, error: null })
    verifyMock.mockResolvedValue({ data: { id: 'factor-1' }, error: null })
    aalMock.mockRejectedValue(new Error('network down'))
    const result = await verifyLoginMfaCode('123456')
    // Robustness: a failed AAL read is treated as not-confirmed.
    expect(result.ok).toBe(false)
  })

  it('succeeds and confirms AAL2 when the code is valid', async () => {
    challengeMock.mockResolvedValue({ data: { id: 'challenge-1' }, error: null })
    verifyMock.mockResolvedValue({ data: { id: 'factor-1' }, error: null })
    aalMock.mockResolvedValue({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null })
    const result = await verifyLoginMfaCode('123456')
    expect(result.ok).toBe(true)
    // The code is sent to Supabase, never stored or logged.
    expect(verifyMock).toHaveBeenCalledWith(
      expect.objectContaining({ factorId: 'factor-1', challengeId: 'challenge-1', code: '123456' }),
    )
  })
})