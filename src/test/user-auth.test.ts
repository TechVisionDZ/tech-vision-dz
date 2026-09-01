import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isValidDisplayName,
  isValidPassword,
  isValidEmail,
  validateSignUp,
  validateLogin,
  validateResetRequest,
} from '../lib/user-auth-utils'

// Mock the Supabase client so query-layer functions can be exercised without a
// real backend. The mock exposes a configurable auth.getUser() so we can test
// the session-gating behaviour (returning false/empty when no user is signed
// in), which is the client-side counterpart of the server-side RLS boundary.
const { getUserMock, insertSpy, deleteSpy, selectMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  insertSpy: vi.fn(),
  deleteSpy: vi.fn(),
  selectMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    auth: { getUser: (...args: unknown[]) => getUserMock(...args) },
    from: (table: string) => {
      if (table === 'saved_articles') {
        return {
          insert: (...args: unknown[]) => insertSpy(table, ...args),
          delete: (...args: unknown[]) => deleteSpy(table, ...args),
        }
      }
      return selectMock(table)
    },
    rpc: vi.fn().mockResolvedValue({ data: false, error: null }),
  },
}))

import {
  saveArticle,
  unsaveArticle,
  toggleSave,
  getSavedArticleIds,
} from '../lib/supabase/queries/savedArticles'
import { getMfaFactors } from '../lib/user-auth'

describe('isValidDisplayName', () => {
  it('accepts a normal display name and trims whitespace', () => {
    expect(isValidDisplayName('أمين بن علي')).toBe(true)
    expect(isValidDisplayName('   ياسمين   ')).toBe(true)
  })

  it('rejects empty and over-long names', () => {
    expect(isValidDisplayName('')).toBe(false)
    expect(isValidDisplayName('    ')).toBe(false)
    expect(isValidDisplayName('أ'.repeat(81))).toBe(false)
  })
})

describe('isValidPassword', () => {
  it('requires at least 8 characters', () => {
    expect(isValidPassword('abcdefgh')).toBe(true)
    expect(isValidPassword('short')).toBe(false)
    expect(isValidPassword('')).toBe(false)
  })
})

describe('isValidEmail', () => {
  it('accepts a well-formed email and rejects malformed ones', () => {
    expect(isValidEmail('user@example.com')).toBe(true)
    expect(isValidEmail('user+tag@example.co')).toBe(true)
    expect(isValidEmail('not-an-email')).toBe(false)
    expect(isValidEmail('a@b.c')).toBe(false)
  })
})

describe('validateSignUp', () => {
  it('accepts a valid registration', () => {
    const result = validateSignUp({
      displayName: 'أمين',
      email: 'user@example.com',
      password: 'password123',
      confirm: 'password123',
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.email).toBe('user@example.com')
      expect(result.displayName).toBe('أمين')
    }
  })

  it('normalizes an empty display name to null', () => {
    const result = validateSignUp({
      displayName: '   ',
      email: 'user@example.com',
      password: 'password123',
      confirm: 'password123',
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.displayName).toBeNull()
    }
  })

  it('rejects a too-long display name', () => {
    const result = validateSignUp({
      displayName: 'أ'.repeat(81),
      email: 'user@example.com',
      password: 'password123',
      confirm: 'password123',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBeTruthy()
  })

  it('rejects an invalid email', () => {
    const result = validateSignUp({
      displayName: '',
      email: 'bad',
      password: 'password123',
      confirm: 'password123',
    })
    expect(result.ok).toBe(false)
  })

  it('rejects a weak password', () => {
    const result = validateSignUp({
      displayName: '',
      email: 'user@example.com',
      password: 'short',
      confirm: 'short',
    })
    expect(result.ok).toBe(false)
  })

  it('rejects mismatched passwords', () => {
    const result = validateSignUp({
      displayName: '',
      email: 'user@example.com',
      password: 'password123',
      confirm: 'password456',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/غير متطابق/)
  })
})

describe('validateLogin', () => {
  it('accepts email + password', () => {
    expect(validateLogin({ email: 'a@b.com', password: 'x' }).ok).toBe(true)
  })

  it('rejects missing credentials', () => {
    expect(validateLogin({ email: '', password: 'x' }).ok).toBe(false)
    expect(validateLogin({ email: 'a@b.com', password: '' }).ok).toBe(false)
  })
})

describe('validateResetRequest', () => {
  it('accepts a valid email', () => {
    expect(validateResetRequest({ email: 'user@example.com' }).ok).toBe(true)
  })

  it('rejects an invalid email', () => {
    expect(validateResetRequest({ email: 'nope' }).ok).toBe(false)
  })
})

describe('saved articles (query layer, session-gated)', () => {
  beforeEach(() => {
    insertSpy.mockReset()
    deleteSpy.mockReset()
    getUserMock.mockReset()
  })

  it('saveArticle returns false when no user is signed in', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } })
    await expect(saveArticle('art-1')).resolves.toBe(false)
    expect(insertSpy).not.toHaveBeenCalled()
  })

  it('unsaveArticle returns false when no user is signed in', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } })
    await expect(unsaveArticle('art-1')).resolves.toBe(false)
    expect(deleteSpy).not.toHaveBeenCalled()
  })

  it('getSavedArticleIds returns [] when no user is signed in', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } })
    await expect(getSavedArticleIds()).resolves.toEqual([])
  })

  it('saveArticle inserts with the authenticated user id (ownership via RLS)', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    insertSpy.mockResolvedValue({ error: null })
    await saveArticle('art-1')
    expect(insertSpy).toHaveBeenCalledWith(
      'saved_articles',
      { user_id: 'user-1', article_id: 'art-1' },
    )
  })

  it('unsaveArticle deletes scoped to the authenticated user + article', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    deleteSpy.mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
    })
    await unsaveArticle('art-1')
    expect(deleteSpy).toHaveBeenCalledWith('saved_articles')
  })

  it('toggleSave unsaves when already saved (prevents double bookmarks)', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    deleteSpy.mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
    })
    const result = await toggleSave('art-1', true)
    expect(result).toBe(true)
    expect(deleteSpy).toHaveBeenCalledWith('saved_articles')
    expect(insertSpy).not.toHaveBeenCalled()
  })

  it('toggleSave saves when not currently saved', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    insertSpy.mockResolvedValue({ error: null })
    const result = await toggleSave('art-1', false)
    expect(result).toBe(true)
    expect(insertSpy).toHaveBeenCalled()
    expect(deleteSpy).not.toHaveBeenCalled()
  })
})

describe('MFA state helpers (session-gated)', () => {
  beforeEach(() => {
    getUserMock.mockReset()
  })

  it('getMfaFactors returns [] when no user is signed in', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } })
    await expect(getMfaFactors()).resolves.toEqual([])
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })
})
