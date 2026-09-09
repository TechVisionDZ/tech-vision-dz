import { beforeEach, describe, expect, it, vi } from 'vitest'

const { resolveSpy, recordSpy } = vi.hoisted(() => ({
  resolveSpy: vi.fn(),
  recordSpy: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: vi.fn((fn: string, args: unknown) => {
      if (fn === 'get_affiliate_link_by_slug') return resolveSpy(args)
      if (fn === 'record_affiliate_click') return recordSpy(args)
      return { data: null, error: { message: 'unknown rpc' } }
    }),
  },
}))

import { resolveAffiliateLinkBySlug, recordAffiliateClick } from '../lib/supabase/queries/affiliate'
import { isValidAffiliateDestinationUrl } from '../admin/lib/adminQueries'

describe('resolveAffiliateLinkBySlug (public /go/ redirect)', () => {
  beforeEach(() => {
    resolveSpy.mockReset()
    recordSpy.mockReset()
  })

  it('returns the link id and destination url for an active slug', async () => {
    resolveSpy.mockResolvedValueOnce({ data: [{ link_id: 'l1', destination_url: 'https://shop.example/product' }] })
    const result = await resolveAffiliateLinkBySlug('my-slug')
    expect(resolveSpy).toHaveBeenCalledWith({ p_slug: 'my-slug' })
    expect(result).toEqual({ linkId: 'l1', destinationUrl: 'https://shop.example/product' })
  })

  it('returns null when the RPC errors', async () => {
    resolveSpy.mockResolvedValueOnce({ data: null, error: { message: 'denied' } })
    expect(await resolveAffiliateLinkBySlug('my-slug')).toBeNull()
  })

  it('returns null when no matching active link exists', async () => {
    resolveSpy.mockResolvedValueOnce({ data: [] })
    expect(await resolveAffiliateLinkBySlug('missing')).toBeNull()
  })
})

describe('recordAffiliateClick', () => {
  it('returns true when the click was recorded', async () => {
    recordSpy.mockResolvedValueOnce({ data: true })
    expect(await recordAffiliateClick('l1')).toBe(true)
  })

  it('passes the optional article id for attribution', async () => {
    recordSpy.mockResolvedValueOnce({ data: true })
    await recordAffiliateClick('l1', 'a1')
    expect(recordSpy).toHaveBeenCalledWith({ p_link_id: 'l1', p_article_id: 'a1' })
  })

  it('passes null article id by default', async () => {
    recordSpy.mockResolvedValueOnce({ data: true })
    await recordAffiliateClick('l1')
    expect(recordSpy).toHaveBeenCalledWith({ p_link_id: 'l1', p_article_id: null })
  })

  it('returns false on RPC error (invalid link never throws)', async () => {
    recordSpy.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
    expect(await recordAffiliateClick('bad')).toBe(false)
  })

  it('returns false when the RPC returns false (inactive or missing link)', async () => {
    recordSpy.mockResolvedValueOnce({ data: false })
    expect(await recordAffiliateClick('l1')).toBe(false)
  })
})

describe('isValidAffiliateDestinationUrl', () => {
  it('accepts https URLs', () => {
    expect(isValidAffiliateDestinationUrl('https://example.com/deal')).toBe(true)
  })

  it('rejects plain http URLs (HTTPS-only requirement)', () => {
    expect(isValidAffiliateDestinationUrl('http://example.com')).toBe(false)
  })

  it('rejects javascript: URLs', () => {
    expect(isValidAffiliateDestinationUrl('javascript:alert(1)')).toBe(false)
  })

  it('rejects data: URLs', () => {
    expect(isValidAffiliateDestinationUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
  })

  it('rejects vbscript: URLs', () => {
    expect(isValidAffiliateDestinationUrl('vbscript:msgbox("x")')).toBe(false)
  })

  it('rejects malformed values', () => {
    expect(isValidAffiliateDestinationUrl('not a url')).toBe(false)
    expect(isValidAffiliateDestinationUrl('')).toBe(false)
  })
})