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

import {
  getAppDownloadTotal,
  recordAppDownload,
  APP_DOWNLOAD_STATS_KEY,
} from '../lib/supabase/queries/appDownloadStats'

// Builds a chainable mock for supabase.from('app_download_stats')
// .select(...).eq(...).maybeSingle() that resolves to the given result.
function mockRead(result: { data?: unknown; error?: unknown }) {
  const query = {
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({
      data: result.data ?? null,
      error: result.error ?? null,
    }),
  }
  fromMock.mockReturnValue({
    select: vi.fn().mockReturnValue(query),
  })
  return query
}

describe('getAppDownloadTotal (public /app counter read)', () => {
  beforeEach(() => {
    fromMock.mockReset()
    rpcMock.mockReset()
  })

  it('returns the download count for the official Android app key', async () => {
    const query = mockRead({ data: { download_count: 1248 } })

    const total = await getAppDownloadTotal()

    expect(total).toBe(1248)
    expect(fromMock).toHaveBeenCalledWith('app_download_stats')
    expect(query.eq).toHaveBeenCalledWith('app_key', APP_DOWNLOAD_STATS_KEY)
  })

  it('returns null when no stats row exists', async () => {
    mockRead({ data: null })
    expect(await getAppDownloadTotal()).toBeNull()
  })

  it('returns null when the read errors (RLS / network)', async () => {
    mockRead({ error: { message: 'denied' } })
    expect(await getAppDownloadTotal()).toBeNull()
  })

  it('returns null when supabase is unconfigured', async () => {
    fromMock.mockImplementation(() => {
      throw new Error('Supabase is not configured')
    })
    expect(await getAppDownloadTotal()).toBeNull()
  })

  it('never invents a number when the row shape is unexpected', async () => {
    mockRead({ data: { download_count: null } })
    expect(await getAppDownloadTotal()).toBeNull()
  })
})

describe('recordAppDownload (fire-and-forget increment)', () => {
  beforeEach(() => {
    fromMock.mockReset()
    rpcMock.mockReset()
  })

  it('calls the SECURITY DEFINER increment RPC', async () => {
    rpcMock.mockResolvedValue({ data: 1249, error: null })
    await recordAppDownload()
    expect(rpcMock).toHaveBeenCalledWith('increment_app_download_count', undefined)
  })

  it('resolves cleanly when the RPC reports an error (never blocks the download)', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'boom' } })
    await expect(recordAppDownload()).resolves.toBeUndefined()
  })

  it('resolves cleanly when the client throws (network / unconfigured)', async () => {
    rpcMock.mockRejectedValue(new Error('network down'))
    await expect(recordAppDownload()).resolves.toBeUndefined()
  })
})