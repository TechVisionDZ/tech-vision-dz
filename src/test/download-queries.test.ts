import { beforeEach, describe, expect, it, vi } from 'vitest'

const { resolveSpy, recordSpy } = vi.hoisted(() => ({
  resolveSpy: vi.fn(),
  recordSpy: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: vi.fn((fn: string, args: unknown) => {
      if (fn === 'get_download_link_by_slug') return resolveSpy(args)
      if (fn === 'record_download_click') return recordSpy(args)
      return { data: null, error: { message: 'unknown rpc' } }
    }),
  },
}))

import { resolveDownloadLinkBySlug, recordDownloadClick } from '../lib/supabase/queries/download'
import { isValidDownloadDestinationUrl } from '../admin/lib/adminQueries'

describe('resolveDownloadLinkBySlug (public /go/d/ redirect)', () => {
  beforeEach(() => {
    resolveSpy.mockReset()
    recordSpy.mockReset()
  })

  it('returns the link id and destination url for an active slug', async () => {
    resolveSpy.mockResolvedValueOnce({ data: [{ link_id: 'l1', destination_url: 'https://dl.example/file.zip' }] })
    const result = await resolveDownloadLinkBySlug('my-download')
    expect(resolveSpy).toHaveBeenCalledWith({ p_slug: 'my-download' })
    expect(result).toEqual({ linkId: 'l1', destinationUrl: 'https://dl.example/file.zip' })
  })

  it('returns null when the RPC errors', async () => {
    resolveSpy.mockResolvedValueOnce({ data: null, error: { message: 'denied' } })
    expect(await resolveDownloadLinkBySlug('my-download')).toBeNull()
  })

  it('returns null when no matching active link exists', async () => {
    resolveSpy.mockResolvedValueOnce({ data: [] })
    expect(await resolveDownloadLinkBySlug('missing')).toBeNull()
  })
})

describe('recordDownloadClick', () => {
  it('returns true when the click was recorded', async () => {
    recordSpy.mockResolvedValueOnce({ data: true })
    expect(await recordDownloadClick('l1')).toBe(true)
  })

  it('passes the optional article id for attribution', async () => {
    recordSpy.mockResolvedValueOnce({ data: true })
    await recordDownloadClick('l1', 'a1')
    expect(recordSpy).toHaveBeenCalledWith({ p_link_id: 'l1', p_article_id: 'a1' })
  })

  it('passes null article id by default', async () => {
    recordSpy.mockResolvedValueOnce({ data: true })
    await recordDownloadClick('l1')
    expect(recordSpy).toHaveBeenCalledWith({ p_link_id: 'l1', p_article_id: null })
  })

  it('returns false on RPC error (invalid link never throws)', async () => {
    recordSpy.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
    expect(await recordDownloadClick('bad')).toBe(false)
  })

  it('returns false when the RPC returns false (inactive or missing link)', async () => {
    recordSpy.mockResolvedValueOnce({ data: false })
    expect(await recordDownloadClick('l1')).toBe(false)
  })
})

describe('isValidDownloadDestinationUrl', () => {
  it('accepts https URLs', () => {
    expect(isValidDownloadDestinationUrl('https://dl.example/file.zip')).toBe(true)
  })

  it('rejects plain http URLs (HTTPS-only requirement)', () => {
    expect(isValidDownloadDestinationUrl('http://dl.example/file.zip')).toBe(false)
  })

  it('rejects javascript: URLs', () => {
    expect(isValidDownloadDestinationUrl('javascript:alert(1)')).toBe(false)
  })

  it('rejects data: URLs', () => {
    expect(isValidDownloadDestinationUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
  })

  it('rejects vbscript: URLs', () => {
    expect(isValidDownloadDestinationUrl('vbscript:msgbox("x")')).toBe(false)
  })

  it('rejects malformed values', () => {
    expect(isValidDownloadDestinationUrl('not a url')).toBe(false)
    expect(isValidDownloadDestinationUrl('')).toBe(false)
  })
})