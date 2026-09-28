import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The tracker is exercised against mocked collaborators so the dedup logic can
// be verified without Supabase, and — importantly — so the test can prove the
// site-visit system never touches the article view counter.
const { recordSpy, incrementArticleViewsSpy, visitorIdSpy } = vi.hoisted(() => ({
  recordSpy: vi.fn(),
  incrementArticleViewsSpy: vi.fn(),
  visitorIdSpy: vi.fn(() => 'visitor-uuid-1'),
}))

vi.mock('../lib/supabase/queries/siteAnalytics', () => ({
  recordSiteVisit: (...args: unknown[]) => recordSpy(...args),
}))

vi.mock('../lib/supabase/queries/articles', () => ({
  incrementArticleViews: (...args: unknown[]) => incrementArticleViewsSpy(...args),
}))

vi.mock('../lib/visitorId', () => ({
  getOrCreateVisitorId: () => visitorIdSpy(),
}))

import { resetSiteVisitTracking, trackSiteVisit } from '../lib/siteVisitTracker'

const DAY = '2026-09-28'
const NEXT_DAY_ISO = '2026-09-29T09:00:00.000Z'

describe('trackSiteVisit', () => {
  beforeEach(() => {
    vi.useRealTimers()
    resetSiteVisitTracking()
    window.sessionStorage.clear()
    recordSpy.mockReset()
    recordSpy.mockResolvedValue(true)
    visitorIdSpy.mockReset()
    visitorIdSpy.mockReturnValue('visitor-uuid-1')
    // No Worker in these unit tests: the /country fetch always fails and the
    // tracker must degrade to recording a NULL country (the pre-country
    // behavior). The country-specific branches are covered in
    // site-visit-country.test.ts.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('worker unavailable')))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('records exactly one visit with the existing visitor id and a null country', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(`${DAY}T10:00:00.000Z`))

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(visitorIdSpy).toHaveBeenCalledTimes(1)
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', null)
  })

  it('dedupes repeat calls within the same day and session', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(`${DAY}T10:00:00.000Z`))

    trackSiteVisit()
    trackSiteVisit()
    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
  })

  it('dedupes across simulated React StrictMode double-mount effects', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(`${DAY}T10:00:00.000Z`))

    // StrictMode mounts, unmounts and remounts, so the effect runs twice with
    // the request still in flight.
    let resolve: (value: boolean) => void = () => {}
    recordSpy.mockReturnValue(
      new Promise<boolean>((r) => {
        resolve = r
      }),
    )

    trackSiteVisit()
    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    resolve(true)
  })

  it('persists the guard so a page reload in the same tab does not re-record', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(`${DAY}T10:00:00.000Z`))

    trackSiteVisit()
    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    const storedDay = window.sessionStorage.getItem('tvdz_site_visit_day')
    expect(storedDay).toBe(DAY)

    // Simulate a full page reload: module state is recreated, sessionStorage
    // is not.
    resetSiteVisitTracking()
    window.sessionStorage.setItem('tvdz_site_visit_day', storedDay ?? '')
    trackSiteVisit()

    expect(recordSpy).toHaveBeenCalledTimes(1)
  })

  it('records again once the Algiers day rolls over', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(`${DAY}T10:00:00.000Z`))
    trackSiteVisit()
    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))

    // Let the in-flight request settle so only the day guard can block.
    vi.setSystemTime(new Date(NEXT_DAY_ISO))
    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(2))
  })

  it('buckets the day key in Africa/Algiers, not in UTC', () => {
    vi.useFakeTimers()
    // 22:30 UTC on the 28th is already 23:30 in Algiers (UTC+1) — still the
    // 28th there. A day key built in the visitor's own zone would be used to
    // compare against the same Algiersed bucketing the database applies.
    vi.setSystemTime(new Date(`${DAY}T22:30:00.000Z`))
    trackSiteVisit()
    expect(window.sessionStorage.getItem('tvdz_site_visit_day')).toBe(DAY)

    // 23:30 UTC on the 28th is 00:30 on the 29th in Algiers.
    vi.setSystemTime(new Date(`${DAY}T23:30:00.000Z`))
    resetSiteVisitTracking()
    trackSiteVisit()
    expect(window.sessionStorage.getItem('tvdz_site_visit_day')).toBe('2026-09-29')
  })

  it('does not record when no visitor id is available', () => {
    visitorIdSpy.mockReturnValue('')
    trackSiteVisit()
    expect(recordSpy).not.toHaveBeenCalled()
  })

  it('swallows a rejected RPC and never throws', async () => {
    recordSpy.mockRejectedValue(new Error('network down'))

    expect(() => trackSiteVisit()).not.toThrow()
    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
  })

  it('keeps working after a failed attempt instead of throwing on the next call', async () => {
    recordSpy.mockRejectedValue(new Error('network down'))
    trackSiteVisit()
    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))

    expect(() => trackSiteVisit()).not.toThrow()
    expect(recordSpy).toHaveBeenCalledTimes(1)
  })

  it('stores no cookie and no new tracking identifier', () => {
    trackSiteVisit()
    expect(document.cookie).toBe('')
    expect(window.sessionStorage.getItem('tvdz_site_visit_day')).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    )
  })

  it('never invokes the article view counter', () => {
    trackSiteVisit()
    trackSiteVisit()
    expect(incrementArticleViewsSpy).not.toHaveBeenCalled()
  })
})
