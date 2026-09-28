import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fromMock, rpcMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  rpcMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    rpc: (fn: string, args?: unknown) => rpcMock(fn, args),
  },
}))

import { recordSiteVisit } from '../lib/supabase/queries/siteAnalytics'

describe('recordSiteVisit', () => {
  beforeEach(() => {
    fromMock.mockReset()
    rpcMock.mockReset()
  })

  it('calls the hardened SECURITY DEFINER RPC with the visitor id and a null country', async () => {
    rpcMock.mockResolvedValue({ data: true, error: null })

    await expect(recordSiteVisit('visitor-uuid-1')).resolves.toBe(true)

    expect(rpcMock).toHaveBeenCalledWith('record_site_visit', {
      p_visitor_id: 'visitor-uuid-1',
      p_country_code: null,
    })
  })

  it('never reads or writes the site_visits table directly', async () => {
    rpcMock.mockResolvedValue({ data: true, error: null })
    await recordSiteVisit('visitor-uuid-1')
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('resolves false when the RPC reports an error (RLS / network)', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'denied' } })
    await expect(recordSiteVisit('visitor-uuid-1')).resolves.toBe(false)
  })

  it('resolves false when Supabase is unconfigured', async () => {
    rpcMock.mockRejectedValue(new Error('Supabase is not configured'))
    await expect(recordSiteVisit('visitor-uuid-1')).resolves.toBe(false)
  })

  it('resolves false when the day was already recorded by another tab', async () => {
    rpcMock.mockResolvedValue({ data: false, error: null })
    await expect(recordSiteVisit('visitor-uuid-1')).resolves.toBe(false)
  })
})
