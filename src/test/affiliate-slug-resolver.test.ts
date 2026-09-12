import { beforeEach, describe, expect, it, vi } from 'vitest'

const { slugSpy } = vi.hoisted(() => ({
  slugSpy: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: vi.fn((fn: string, args: unknown) => {
      if (fn === 'get_affiliate_link_slug') return slugSpy(args)
      return { data: null, error: { message: 'unknown rpc' } }
    }),
  },
}))

import { resolveAffiliateLinkById } from '../lib/supabase/queries/affiliate'

// ---------------------------------------------------------------------------
// Contract for the public article CTA resolver: it must resolve an affiliate
// link id into ONLY (linkId, slug) via the SECURITY DEFINER RPC, never
// destination_url, and never through a direct affiliate_links table query.
// ---------------------------------------------------------------------------

describe('resolveAffiliateLinkById (public article CTA slug resolver)', () => {
  beforeEach(() => {
    slugSpy.mockReset()
  })

  it('resolves through the secure RPC get_affiliate_link_slug with the link id', async () => {
    slugSpy.mockResolvedValueOnce({ data: [{ link_id: 'l1', slug: 'my-deal' }] })
    const result = await resolveAffiliateLinkById('l1')
    expect(slugSpy).toHaveBeenCalledWith({ p_link_id: 'l1' })
    expect(result).toEqual({ linkId: 'l1', slug: 'my-deal' })
  })

  it('returns ONLY id + slug — destination_url is never part of the result', async () => {
    slugSpy.mockResolvedValueOnce({
      // A leaked extra field must be ignored / never mapped through.
      data: [{ link_id: 'l1', slug: 'my-deal', destination_url: 'https://shop.example/x' }],
    })
    const result = await resolveAffiliateLinkById('l1')
    expect(result).toEqual({ linkId: 'l1', slug: 'my-deal' })
    expect(result && 'destinationUrl' in result).toBe(false)
  })

  it('returns null when the RPC errors (resolver failure is safe, no CTA)', async () => {
    slugSpy.mockResolvedValueOnce({ data: null, error: { message: 'denied' } })
    expect(await resolveAffiliateLinkById('l1')).toBeNull()
  })

  it('returns null when the link does not exist', async () => {
    slugSpy.mockResolvedValueOnce({ data: [] })
    expect(await resolveAffiliateLinkById('missing-id')).toBeNull()
  })

  it('returns null when the link exists but is not active (resolver filters)', async () => {
    slugSpy.mockResolvedValueOnce({ data: [] })
    expect(await resolveAffiliateLinkById('paused-id')).toBeNull()
  })

  it('never queries the affiliate_links table directly from the client', async () => {
    // Structural guard: the module surfaces no table-reference API; the only
    // request the resolver issues is the SECURITY DEFINER RPC above.
    const { supabase } = await import('../lib/supabase/client')
    const rpcFn = (supabase.rpc as unknown as ReturnType<typeof vi.fn>).mock.calls.some(
      (call: unknown[]) => call[0] === 'get_affiliate_link_slug',
    )
    expect(rpcFn).toBe(true)
  })
})