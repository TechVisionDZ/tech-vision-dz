import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isValidContactName,
  isValidSubject,
  isValidMessage,
  contactCooldownRemaining,
  markContactAttempt,
} from '../lib/supabase/queries/contact'

function createStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  }
}

describe('isValidContactName', () => {
  it('accepts a normal name', () => {
    expect(isValidContactName('أحمد بن يوسف')).toBe(true)
  })

  it('trims surrounding whitespace', () => {
    expect(isValidContactName('   أحمد    ')).toBe(true)
  })

  it('rejects empty and over-long names', () => {
    expect(isValidContactName('')).toBe(false)
    expect(isValidContactName('    ')).toBe(false)
    expect(isValidContactName('أ'.repeat(121))).toBe(false)
  })
})

describe('isValidSubject', () => {
  it('accepts a normal subject', () => {
    expect(isValidSubject('اقتراح موضوع جديد')).toBe(true)
    expect(isValidSubject('x'.repeat(200))).toBe(true)
  })

  it('rejects empty and over-long subjects', () => {
    expect(isValidSubject('  ')).toBe(false)
    expect(isValidSubject('x'.repeat(201))).toBe(false)
  })
})

describe('isValidMessage', () => {
  it('accepts a normal message', () => {
    expect(isValidMessage('مرحباً، أود الاستفسار عن...')).toBe(true)
    expect(isValidMessage('x'.repeat(4000))).toBe(true)
  })

  it('rejects empty and over-long messages', () => {
    expect(isValidMessage('')).toBe(false)
    expect(isValidMessage('x'.repeat(4001))).toBe(false)
  })
})

describe('contact cooldown', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { localStorage: createStorage() })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns 0 when there is no prior attempt', () => {
    expect(contactCooldownRemaining('a@b.com')).toBe(0)
  })

  it('returns the remaining countdown after a recent attempt', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
      expect(markContactAttempt('a@b.com')).toBe(true)
      expect(contactCooldownRemaining('A@B.COM')).toBe(5 * 60_000)
      vi.setSystemTime(new Date('2026-01-01T00:06:00Z'))
      expect(contactCooldownRemaining('a@b.com')).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('handles a throwing storage gracefully', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('denied')
        },
        setItem: () => {
          throw new Error('denied')
        },
      },
    })
    expect(contactCooldownRemaining('a@b.com')).toBe(0)
    expect(markContactAttempt('a@b.com')).toBe(false)
  })
})