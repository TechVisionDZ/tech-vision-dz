import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isValidEmail as edgeIsValidEmail,
  isValidWebhookSecret,
  normalizeEmail,
  isEligibleSubscriber,
  parseMaxRecipients,
  resolveSiteUrl,
  type SubscriberRow,
} from '../../supabase/functions/send-newsletter/_shared/validation'
import {
  buildLogoUrl,
  renderEmailHtml,
  renderEmailText,
  stripHtmlTags,
} from '../../supabase/functions/send-newsletter/_shared/template'

// ---------------------------------------------------------------------------
// Phase 1 newsletter delivery — pure unit tests.
//
// The send-newsletter Edge Function is split so that its validation and email
// template helpers are plain TypeScript with no Deno or npm imports. Those
// helpers live outside src/ but are imported here directly so the core send
// logic (eligibility, unsubscribe URL rendering, List-Unsubscribe content) is
// covered by the same vitest suite as the rest of the app.
//
// The frontend query functions (subscribe/unsubscribe) are exercised against a
// mocked Supabase client so no live backend is required.
// ---------------------------------------------------------------------------

const { rpcMock, insertMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  insertMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
    from: (table: string) => {
      if (table === 'newsletter_subscribers') {
        return {
          insert: (...args: unknown[]) => insertMock(table, ...args),
        }
      }
      return { insert: vi.fn() }
    },
  },
}))

import {
  subscribeNewsletter,
  unsubscribeNewsletter,
} from '../lib/supabase/queries/newsletter'

describe('edge validation helpers', () => {
  it('validates well-formed and rejects malformed emails', () => {
    expect(edgeIsValidEmail('user@example.com')).toBe(true)
    expect(edgeIsValidEmail('User+tag@Example.co')).toBe(true)
    expect(edgeIsValidEmail('not-an-email')).toBe(false)
    expect(edgeIsValidEmail('a@b.c')).toBe(false)
    expect(edgeIsValidEmail('')).toBe(false)
  })

  it('normalizes email case and surrounding whitespace', () => {
    expect(normalizeEmail('  USER@Example.COM  ')).toBe('user@example.com')
  })
})

describe('parseMaxRecipients (fail-safe cap)', () => {
  it('defaults to 100 when the variable is missing', () => {
    expect(parseMaxRecipients(null)).toBe(100)
    expect(parseMaxRecipients(undefined)).toBe(100)
    expect(parseMaxRecipients('')).toBe(100)
    expect(parseMaxRecipients('   ')).toBe(100)
  })

  it('accepts a valid positive integer and keeps it', () => {
    expect(parseMaxRecipients('50')).toBe(50)
    expect(parseMaxRecipients('  7  ')).toBe(7)
  })

  it('falls back to 100 for negative, zero, and fractional values', () => {
    expect(parseMaxRecipients('-1')).toBe(100)
    expect(parseMaxRecipients('0')).toBe(100)
    expect(parseMaxRecipients('3.5')).toBe(100)
  })

  it('falls back to 100 for non-numeric junk', () => {
    expect(parseMaxRecipients('abc')).toBe(100)
    expect(parseMaxRecipients('NaN')).toBe(100)
    expect(parseMaxRecipients('Infinity')).toBe(100)
    expect(parseMaxRecipients('-Infinity')).toBe(100)
  })

  it('hard-caps valid values above 100', () => {
    expect(parseMaxRecipients('500')).toBe(100)
    expect(parseMaxRecipients('100')).toBe(100)
    expect(parseMaxRecipients('101')).toBe(100)
  })
})

describe('resolveSiteUrl (fail-closed site URL)', () => {
  it('resolves null when the variable is missing or blank', () => {
    expect(resolveSiteUrl(null)).toBeNull()
    expect(resolveSiteUrl(undefined)).toBeNull()
    expect(resolveSiteUrl('')).toBeNull()
    expect(resolveSiteUrl('    ')).toBeNull()
  })

  it('normalizes a configured http(s) URL and strips trailing slashes', () => {
    expect(resolveSiteUrl('https://techvisiondz.com')).toBe(
      'https://techvisiondz.com',
    )
    expect(resolveSiteUrl('https://techvisiondz.com///')).toBe(
      'https://techvisiondz.com',
    )
    expect(resolveSiteUrl('  http://example.test/  ')).toBe('http://example.test')
  })

  it('rejects non-http(s) schemes that could build unsafe unsubscribe links', () => {
    expect(resolveSiteUrl('javascript:alert(1)')).toBeNull()
    expect(resolveSiteUrl('ftp://example.test')).toBeNull()
    expect(resolveSiteUrl('example.test')).toBeNull()
  })
})

describe('isValidWebhookSecret (webhook auth)', () => {
  it('accepts the correct secret', () => {
    expect(isValidWebhookSecret('s3cret', 's3cret')).toBe(true)
  })

  it('rejects a missing x-webhook-secret header', () => {
    expect(isValidWebhookSecret(null, 's3cret')).toBe(false)
  })

  it('rejects an incorrect x-webhook-secret header', () => {
    expect(isValidWebhookSecret('wrong', 's3cret')).toBe(false)
  })

  it('rejects an empty configured secret', () => {
    expect(isValidWebhookSecret('', '')).toBe(false)
  })
})

import sendNewsletterIndexSource from '../../supabase/functions/send-newsletter/index.ts?raw'

describe('send-newsletter webhook secret source', () => {
  it('reads the NEWSLETTER_WEBHOOK_SECRET environment variable', () => {
    expect(sendNewsletterIndexSource).toContain(
      "Deno.env.get('NEWSLETTER_WEBHOOK_SECRET')",
    )
  })

  it('no longer reads the legacy WEBHOOK_SECRET variable', () => {
    expect(sendNewsletterIndexSource).not.toContain(
      "Deno.env.get('WEBHOOK_SECRET')",
    )
  })

  it('reports the missing variable under its newsletter-specific name', () => {
    expect(sendNewsletterIndexSource).toContain(
      "error: 'NEWSLETTER_WEBHOOK_SECRET is not configured.'",
    )
  })
})

describe('isEligibleSubscriber (send eligibility)', () => {
  function row(overrides: Partial<SubscriberRow> = {}): SubscriberRow {
    return {
      id: 'sub-1',
      email: 'user@example.com',
      is_active: true,
      unsubscribed_at: null,
      unsubscribe_token: 'token-123',
      ...overrides,
    }
  }

  it('accepts an active subscriber that has never unsubscribed', () => {
    expect(isEligibleSubscriber(row())).toBe(true)
  })

  it('excludes inactive subscribers', () => {
    expect(isEligibleSubscriber(row({ is_active: false }))).toBe(false)
  })

  it('excludes subscribers who already unsubscribed', () => {
    expect(
      isEligibleSubscriber(row({ unsubscribed_at: '2026-01-01T00:00:00Z' })),
    ).toBe(false)
  })

  it('excludes rows missing an unsubscribe token (cannot render a safe link)', () => {
    expect(isEligibleSubscriber(row({ unsubscribe_token: null }))).toBe(false)
    expect(isEligibleSubscriber(row({ unsubscribe_token: '' }))).toBe(false)
  })

  it('excludes rows whose email is no longer valid', () => {
    expect(isEligibleSubscriber(row({ email: 'not-an-email' }))).toBe(false)
  })
})

describe('newsletter email template', () => {
  const base = {
    bodyHtml: '<p>مرحباً بكم في نشرتنا البريدية</p>',
    siteUrl: 'https://techvisiondz.com',
    unsubscribeUrl:
      'https://techvisiondz.com/newsletter/unsubscribe?token=abc%2Fdef',
  }

  it('renderEmailHtml includes branding and the unsubscribe link', () => {
    const html = renderEmailHtml({ ...base, bodyText: null })
    expect(html).toContain('TECH VISION DZ')
    expect(html).toContain(
      'https://techvisiondz.com/newsletter/unsubscribe?token=abc%2Fdef',
    )
    expect(html).toContain('dir="auto"')
    expect(html).toContain('<html lang="ar"')
  })

  it('renderEmailHtml uses an RTL Arabic document with automatic content direction', () => {
    const html = renderEmailHtml({ ...base, bodyText: null })
    expect(html).toContain('<html lang="ar" dir="rtl">')
    // The campaign body stays auto-directed so embedded Latin text still flows LTR.
    expect(html).toContain('<td dir="auto" lang="ar" style=')
  })

  it('renderEmailHtml embeds the official site logo via an HTTPS absolute URL', () => {
    const html = renderEmailHtml({ ...base, bodyText: null })
    expect(html).toContain('src="https://techvisiondz.com/images/logo.png"')
    // The logo URL must be a valid HTTPS absolute URL (no relative path).
    expect(html).toMatch(/\bhttps:\/\/techvisiondz\.com\/images\/logo\.png\b/)
    expect(html).not.toMatch(/src="\/images\//)
  })

  it('renderEmailHtml gives the logo accessible alt text and explicit dimensions', () => {
    const html = renderEmailHtml({ ...base, bodyText: null })
    expect(html).toContain('alt="TECH VISION DZ"')
    expect(html).toContain('width="180"')
    expect(html).toContain('height="92"')
  })

  it('renderEmailHtml links the logo and brand to the official website URL', () => {
    const html = renderEmailHtml({ ...base, bodyText: null })
    expect(html).toContain('href="https://techvisiondz.com"')
  })

  it('renderEmailHtml never embeds base64 or data-URI images', () => {
    const html = renderEmailHtml({ ...base, bodyText: null })
    expect(html).not.toMatch(/base64,/i)
    expect(html).not.toMatch(/data:image\/(?:png|jpeg|jpg|gif|webp|svg)/i)
    expect(html).not.toContain('data:')
  })

  it('buildLogoUrl points at the official logo asset from the configured origin', () => {
    expect(buildLogoUrl('https://techvisiondz.com')).toBe(
      'https://techvisiondz.com/images/logo.png',
    )
    expect(buildLogoUrl('https://techvisiondz.com///')).toBe(
      'https://techvisiondz.com/images/logo.png',
    )
  })

  it('renderEmailText falls back to a stripped-text version of the html body', () => {
    const text = renderEmailText({ ...base, bodyText: null })
    expect(text).toContain('مرحباً بكم في نشرتنا البريدية')
    expect(text).toContain(
      'https://techvisiondz.com/newsletter/unsubscribe?token=abc%2Fdef',
    )
  })

  it('renderEmailText prefers an explicit plain-text body', () => {
    const text = renderEmailText({
      ...base,
      bodyText: 'نص بديل مخصص',
    })
    expect(text).toContain('نص بديل مخصص')
    expect(text).not.toContain('مرحباً بكم')
  })

  it('stripHtmlTags removes markup while preserving inline text', () => {
    const stripped = stripHtmlTags('<p>Hello <b>World</b></p><p>Second</p>')
    expect(stripped).toBe('Hello World\nSecond')
  })
})

describe('newsletter query layer (frontend, mocked client)', () => {
  beforeEach(() => {
    rpcMock.mockReset()
    insertMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('subscribeNewsletter inserts the normalized email into newsletter_subscribers', async () => {
    insertMock.mockResolvedValue({ error: null })
    await expect(
      subscribeNewsletter('  User@Example.COM '),
    ).resolves.toBe('subscribed')
    expect(insertMock).toHaveBeenCalledWith(
      'newsletter_subscribers',
      { email: 'user@example.com' },
    )
  })

  it('subscribeNewsletter maps a duplicate-key error to already', async () => {
    insertMock.mockResolvedValue({ error: { code: '23505' } })
    await expect(subscribeNewsletter('user@example.com')).resolves.toBe('already')
  })

  it('unsubscribeNewsletter calls the RPC with the token', async () => {
    rpcMock.mockResolvedValue({ data: true, error: null })
    await expect(unsubscribeNewsletter('  token-123 ')).resolves.toBe(true)
    expect(rpcMock).toHaveBeenCalledWith('newsletter_unsubscribe', {
      p_token: 'token-123',
    })
  })

  it('unsubscribeNewsletter returns false when the RPC reports no change', async () => {
    rpcMock.mockResolvedValue({ data: false, error: null })
    await expect(unsubscribeNewsletter('unknown-token')).resolves.toBe(false)
  })

  it('unsubscribeNewsletter returns false for an empty token without calling the server', async () => {
    await expect(unsubscribeNewsletter('   ')).resolves.toBe(false)
    expect(rpcMock).not.toHaveBeenCalled()
  })

  it('unsubscribeNewsletter propagates RPC errors', async () => {
    rpcMock.mockResolvedValue({ data: null, error: new Error('RPC down') })
    await expect(unsubscribeNewsletter('token-123')).rejects.toThrow('RPC down')
  })
})