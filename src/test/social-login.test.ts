import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Session } from '@supabase/supabase-js'
import {
  loginUser,
  signInWithGoogle,
  signInWithMicrosoft,
} from '../lib/user-auth'

// Mock the Supabase client so the OAuth helpers can be exercised without any
// real provider credentials or a live backend. The mock records every
// signInWithOAuth call so tests can assert the exact provider identifier.
const { oauthMock, passwordMock } = vi.hoisted(() => ({
  oauthMock: vi.fn(),
  passwordMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => passwordMock(...args),
      signInWithOAuth: (...args: unknown[]) => oauthMock(...args),
    },
  },
}))

// getSiteOrigin falls back to window.location.origin inside a browser; jsdom
// provides a stable origin so redirectTo resolves to a trusted absolute URL.
describe('social login helpers', () => {
  beforeEach(() => {
    oauthMock.mockReset()
    passwordMock.mockReset()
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

  it('Microsoft starts an OAuth flow with provider azure', async () => {
    oauthMock.mockResolvedValue({ data: { url: 'https://example.com' }, error: null })
    const { error } = await signInWithMicrosoft()
    expect(error).toBeNull()
    expect(oauthMock).toHaveBeenCalledTimes(1)
    expect(oauthMock).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'azure' }),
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
})

describe('existing email/password login remains intact', () => {
  beforeEach(() => {
    oauthMock.mockReset()
    passwordMock.mockReset()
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
