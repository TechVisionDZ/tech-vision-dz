import { beforeEach, describe, expect, it, vi } from 'vitest'
import { registerUser } from '../lib/user-auth'

const { signUpMock } = vi.hoisted(() => ({
  signUpMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    auth: {
      signUp: (...args: unknown[]) => signUpMock(...args),
    },
  },
}))

const validInput = {
  email: 'user@example.com',
  password: 'StrongPass123!',
  displayName: 'User',
}

describe('registerUser legal consent guard', () => {
  beforeEach(() => {
    signUpMock.mockReset()
  })

  it('never creates an auth user when consent was not given', async () => {
    const result = await registerUser({
      ...validInput,
      legalConsentAccepted: false,
    })
    expect(signUpMock).not.toHaveBeenCalled()
    expect(result).toEqual({
      ok: false,
      requiresConfirmation: false,
      userId: null,
      sessionCreated: false,
      error: 'legal-consent-required',
    })
  })

  it('proceeds with sign-up when consent was given', async () => {
    signUpMock.mockResolvedValue({
      data: {
        user: { id: 'user-1', email_confirmed_at: null },
        session: null,
      },
      error: null,
    })
    const result = await registerUser({
      ...validInput,
      legalConsentAccepted: true,
    })
    expect(signUpMock).toHaveBeenCalledTimes(1)
    expect(result.ok).toBe(true)
    expect(result.requiresConfirmation).toBe(true)
  })
})
