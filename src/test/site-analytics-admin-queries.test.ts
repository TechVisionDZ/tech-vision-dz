import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fromMock, rpcMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  rpcMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    rpc: (fn: string, args?: unknown) =>
      args === undefined ? rpcMock(fn) : rpcMock(fn, args),
  },
}))

import {
  SITE_VISIT_DAYS_MAX,
  SITE_VISIT_DAYS_MIN,
  clampSiteVisitDays,
  getSiteVisitCountries,
  getSiteVisitDaily,
  getSiteVisitStats,
} from '../lib/supabase/queries/siteAnalytics'

import appSource from '../../src/App.tsx?raw'
import adminLayoutSource from '../admin/components/AdminLayout.tsx?raw'

describe('getSiteVisitStats', () => {
  beforeEach(() => {
    fromMock.mockReset()
    rpcMock.mockReset()
  })

  it('maps every counter returned by get_site_visit_stats', async () => {
    rpcMock.mockResolvedValue({
      data: {
        today: 12,
        yesterday: 9,
        last_7_days: 45,
        last_30_days: 120,
        unique_visitors_30d: 80,
        lifetime: 501,
      },
      error: null,
    })

    await expect(getSiteVisitStats()).resolves.toEqual({
      today: 12,
      yesterday: 9,
      last_7_days: 45,
      last_30_days: 120,
      unique_visitors_30d: 80,
      lifetime: 501,
    })

    expect(rpcMock).toHaveBeenCalledWith('get_site_visit_stats')
  })

  it('coerces junk/negative counts to zero instead of rendering NaN or Infinity', async () => {
    rpcMock.mockResolvedValue({
      data: {
        today: '12',
        yesterday: null,
        last_7_days: Number.NaN,
        last_30_days: 5.9,
        unique_visitors_30d: -3,
        lifetime: 'abc',
      },
      error: null,
    })

    await expect(getSiteVisitStats()).resolves.toEqual({
      today: 12,
      yesterday: 0,
      last_7_days: 0,
      last_30_days: 5,
      unique_visitors_30d: 0,
      lifetime: 0,
    })
  })

  it('throws on a PostgREST error so the admin page can show a failure state', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'denied' } })
    await expect(getSiteVisitStats()).rejects.toThrow('denied')
  })

  it('throws when the RPC rejects entirely', async () => {
    rpcMock.mockRejectedValue(new Error('network failure'))
    await expect(getSiteVisitStats()).rejects.toThrow('network failure')
  })
})

describe('clampSiteVisitDays', () => {
  it('keeps the RPC window inside the migration-0067 bounds', () => {
    expect(clampSiteVisitDays(30)).toBe(30)
    expect(clampSiteVisitDays(0)).toBe(SITE_VISIT_DAYS_MIN)
    expect(clampSiteVisitDays(-5)).toBe(SITE_VISIT_DAYS_MIN)
    expect(clampSiteVisitDays(999)).toBe(SITE_VISIT_DAYS_MAX)
    expect(clampSiteVisitDays(7.9)).toBe(7)
    expect(clampSiteVisitDays(Number.NaN)).toBe(SITE_VISIT_DAYS_MAX)
  })
})

describe('getSiteVisitDaily', () => {
  beforeEach(() => {
    fromMock.mockReset()
    rpcMock.mockReset()
  })

  it('calls get_site_visit_daily with the clamped window and maps+sorts rows', async () => {
    rpcMock.mockResolvedValue({
      data: [
        { day: '2026-09-28', visitors: 5 },
        { day: '', visitors: 3 },
        { day: 123 as unknown as string, visitors: 2 },
        { day: '2026-09-01', visitors: 8 },
      ],
      error: null,
    })

    const rows = await getSiteVisitDaily(30)
    expect(rows.map((r) => r.day)).toEqual(['2026-09-01', '2026-09-28'])
    expect(rows[0]).toEqual({ day: '2026-09-01', visitors: 8 })
    expect(rpcMock).toHaveBeenCalledWith('get_site_visit_daily', { p_days: 30 })
  })

  it('clamps an out-of-range window and lets the RPC zero-fill days', async () => {
    rpcMock.mockResolvedValue({ data: [], error: null })
    await getSiteVisitDaily(0)
    expect(rpcMock).toHaveBeenCalledWith('get_site_visit_daily', { p_days: 1 })
    await getSiteVisitDaily(5000)
    expect(rpcMock).toHaveBeenCalledWith('get_site_visit_daily', { p_days: 366 })
  })

  it('resolves [] when the RPC returns no array', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })
    await expect(getSiteVisitDaily(30)).resolves.toEqual([])
  })

  it('throws on a PostgREST error', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'db down' } })
    await expect(getSiteVisitDaily(30)).rejects.toThrow('db down')
  })
})

describe('getSiteVisitCountries', () => {
  beforeEach(() => {
    fromMock.mockReset()
    rpcMock.mockReset()
  })

  it('maps country rows, sorts by visitors desc, ties by code asc, NULL last', async () => {
    rpcMock.mockResolvedValue({
      data: [
        { country_code: null, visitors: 5, total: 25 },
        { country_code: 'FR', visitors: 10, total: 25 },
        { country_code: 'DZ', visitors: 10, total: 25 },
      ],
      error: null,
    })

    const rows = await getSiteVisitCountries(30)
    expect(rows.map((r) => r.country_code)).toEqual(['DZ', 'FR', null])
    expect(rows[0]).toEqual({ country_code: 'DZ', visitors: 10, total: 25 })
    expect(rpcMock).toHaveBeenCalledWith('get_site_visit_countries', { p_days: 30 })
  })

  it('resolves [] when the RPC returns no array', async () => {
    rpcMock.mockResolvedValue({ data: undefined, error: null })
    await expect(getSiteVisitCountries(30)).resolves.toEqual([])
  })

  it('throws on a PostgREST error', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'denied' } })
    await expect(getSiteVisitCountries(30)).rejects.toThrow('denied')
  })
})

describe('admin site analytics read layer contract', () => {
  beforeEach(() => {
    fromMock.mockReset()
    rpcMock.mockReset()
  })

  it('exposes no table path: every read goes through the admin-only RPCs', async () => {
    rpcMock.mockResolvedValue({ data: [], error: null })
    await getSiteVisitStats()
    await getSiteVisitDaily(7)
    await getSiteVisitCountries(7)
    expect(fromMock).not.toHaveBeenCalled()
  })
})

describe('admin site analytics authorization contract (source)', () => {
  const adminBlock = appSource.match(
    /<Route\s+path="\/admin"\s+element={<RequireAdmin\s*\/>}>([\s\S]*?)<\/Route>\s*<\/Route>/,
  )?.[1]

  it('App.tsx nests the site-analytics route inside RequireAdmin/AdminLayout', () => {
    expect(adminBlock).toBeDefined()
    expect(adminBlock).toContain('site-analytics')
    expect(adminBlock).toContain(
      'site-analytics" element={<AdminSiteAnalyticsPage />}',
    )
  })

  it('AdminLayout links the Arabic nav item to the analytics page', () => {
    expect(adminLayoutSource).toContain('إحصائيات الزيارات')
    expect(adminLayoutSource).toContain('/admin/site-analytics')
  })
})