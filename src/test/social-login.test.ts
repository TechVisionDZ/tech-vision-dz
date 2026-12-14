import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Session } from '@supabase/supabase-js'
import { loginUser, signInWithGoogle, signInWithProvider } from '../lib/user-auth'

// Mock the Supabase client so the OAuth helpers can be exercised without any
// real provider credentials or a live backend. The mock records every
// signInWithOAuth call so tests can assert the exact provider identifier.
const { oauthMock, passwordMock, passkeyMock } = vi.hoisted(() => ({
  oauthMock: vi.fn(),
  passwordMock: vi.fn(),
  passkeyMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => passwordMock(...args),
      signInWithOAuth: (...args: unknown[]) => oauthMock(...args),
      signInWithPasskey: (...args: unknown[]) => passkeyMock(...args),
    },
  },
}))

import { signInWithPasskey } from '../lib/user-auth'

// getSiteOrigin falls back to window.location.origin inside a browser; jsdom
// provides a stable origin so redirectTo resolves to a trusted absolute URL.
describe('social login helpers', () => {
  beforeEach(() => {
    oauthMock.mockReset()
    passwordMock.mockReset()
    passkeyMock.mockReset()
  })

  it('Google starts an OAuth flow with provider google', async () => {
    oauthMock.mockResolvedValue({ data: { url: 'https://example.com' }, error: null })
    const { error } = await signInWithGoogle()
    expect(error).toBeNull()
    expect(oauthMock).toHaveBeenCalledTimes(1)
    expect(oauthMock).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'google' }),
    )
  })

  it('the OAuth redirect target uses the trusted site origin', async () => {
    oauthMock.mockResolvedValue({ data: { url: 'https://example.com' }, error: null })
    await signInWithGoogle()
    const options = oauthMock.mock.calls[0][0]
    expect(options.options.redirectTo.startsWith('http')).toBe(true)
  })

  it('surfaces an OAuth error without throwing', async () => {
    oauthMock.mockResolvedValue({ data: { url: null }, error: { message: 'provider disabled' } })
    const { error } = await signInWithGoogle()
    expect(error).toBe('provider disabled')
  })

  it.each([
    ['google', 'google'],
    ['github', 'github'],
    ['twitter', 'twitter'],
    ['custom:vk', 'custom:vk'],
    ['facebook', 'facebook'],
  ] as const)('starts an OAuth flow for %s', async (provider, expected) => {
    oauthMock.mockResolvedValue({ data: { url: 'https://example.com' }, error: null })
    const { error } = await signInWithProvider(provider)
    expect(error).toBeNull()
    expect(oauthMock).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: expected,
        options: expect.objectContaining({
          redirectTo: expect.stringMatching(/\/auth\/login$/),
        }),
      }),
    )
  })
})

describe('existing email/password login remains intact', () => {
  beforeEach(() => {
    oauthMock.mockReset()
    passwordMock.mockReset()
    passkeyMock.mockReset()
  })

  it('signs in with email + password via signInWithPassword', async () => {
    passwordMock.mockResolvedValue({ data: { session: {} as Session }, error: null })
    const { ok, error } = await loginUser('user@example.com', 'password')
    expect(ok).toBe(true)
    expect(error).toBeNull()
    expect(passwordMock).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'password',
    })
    expect(oauthMock).not.toHaveBeenCalled()
  })

  it('surfaces a password login error', async () => {
    passwordMock.mockResolvedValue({
      data: { session: null },
      error: { message: 'invalid credentials' },
    })
    const { ok, error } = await loginUser('user@example.com', 'wrong')
    expect(ok).toBe(false)
    expect(error).toBe('invalid credentials')
  })
})

describe('Passkey login helper', () => {
  beforeEach(() => {
    passkeyMock.mockReset()
  })

  it('signs in using the Supabase Passkey API and reports success', async () => {
    passkeyMock.mockResolvedValue({
      data: { session: {} as Session, user: {} },
      error: null,
    })

    await expect(signInWithPasskey()).resolves.toEqual({
      ok: true,
      error: null,
    })
    expect(passkeyMock).toHaveBeenCalledTimes(1)
    expect(passkeyMock).toHaveBeenCalledWith()
  })

  it('reports cancellation or no matching passkey without a generic connection error', async () => {
    passkeyMock.mockResolvedValue({
      data: null,
      error: {
        name: 'NotAllowedError',
        message: 'The operation either timed out or was not allowed.',
      },
    })

    const result = await signInWithPasskey()
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/مفتاح مرور مطابق أو تم إلغاء الطلب/)
  })

  it('explains RP ID/origin errors', async () => {
    passkeyMock.mockResolvedValue({
      data: null,
      error: {
        name: 'SecurityError',
        code: 'ERROR_INVALID_RP_ID',
        message: 'The RP ID is invalid for this domain',
      },
    })

    const result = await signInWithPasskey()
    expect(result.ok).toBe(false)
    expect(result.error).toContain('techvisiondz.com')
  })

  it('explains unsupported browser and missing Passkey errors', async () => {
    passkeyMock.mockResolvedValueOnce({
      data: null,
      error: {
        name: 'AuthUnknownError',
        message: 'Browser does not support WebAuthn',
      },
    })
    await expect(signInWithPasskey()).resolves.toMatchObject({
      ok: false,
      error: 'هذا المتصفح أو الجهاز لا يدعم مفاتيح المرور.',
    })

    passkeyMock.mockResolvedValueOnce({
      data: null,
      error: {
        name: 'AuthApiError',
        code: 'passkey_not_found',
        message: 'No matching passkey',
      },
    })
    await expect(signInWithPasskey()).resolves.toMatchObject({
      ok: false,
      error: 'لا يوجد مفتاح مرور مطابق لهذا الحساب. استخدم طريقة تسجيل دخول أخرى.',
    })
  })

  it('returns a safe generic message for other authentication errors', async () => {
    passkeyMock.mockResolvedValue({
      data: null,
      error: {
        name: 'AuthApiError',
        code: 'unexpected_error',
        message: 'Internal server details',
      },
    })

    const result = await signInWithPasskey()
    expect(result.ok).toBe(false)
    expect(result.error).toBe(
      'تعذر تسجيل الدخول بمفتاح المرور. حاول مجدداً أو استخدم طريقة أخرى.',
    )
    expect(result.error).not.toContain('Internal server details')
  })
})
