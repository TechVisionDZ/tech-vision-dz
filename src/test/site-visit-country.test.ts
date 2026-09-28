import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The worker/test bridge is exercised against mocked collaborators (Supabase
// RPC + visitor id) and a stubbed global fetch, so the full /country ->
// recordSiteVisit path is verified without any network.
const { recordSpy, visitorIdSpy } = vi.hoisted(() => ({
  recordSpy: vi.fn(),
  visitorIdSpy: vi.fn(() => 'visitor-uuid-1'),
}))

vi.mock('../lib/supabase/queries/siteAnalytics', () => ({
  recordSiteVisit: (...args: unknown[]) => recordSpy(...args),
}))

vi.mock('../lib/visitorId', () => ({
  getOrCreateVisitorId: () => visitorIdSpy(),
}))

import { resetSiteVisitTracking, trackSiteVisit } from '../lib/siteVisitTracker'

const DAY = '2026-09-28'
const NEXT_DAY_ISO = '2026-09-29T09:00:00.000Z'

type FetchArgs = [string | URL | Request, RequestInit?]

function jsonResponse(payload: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 503,
    json: async () => payload,
  } as unknown as Response
}

function brokenJsonResponse(): Response {
  return {
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError('Unexpected token < in JSON at position 0')
    },
  } as unknown as Response
}

function abortSignalInit(fetchMock: ReturnType<typeof vi.fn>): AbortSignal | undefined {
  return fetchMock.mock.calls[0]?.[1]?.signal
}

describe('trackSiteVisit with the country worker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(`${DAY}T10:00:00.000Z`))
    resetSiteVisitTracking()
    window.sessionStorage.clear()
    recordSpy.mockReset()
    recordSpy.mockResolvedValue(true)
    visitorIdSpy.mockReset()
    visitorIdSpy.mockReturnValue('visitor-uuid-1')
  })

  afterEach(() => {
    vi.stubGlobal('fetch', undefined)
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('records the visit with the country reported by /country and no extra id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ country: 'DZ' }))
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', 'DZ')
    expect(visitorIdSpy).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('requests /country from the same origin with an abort timeout', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ country: 'DZ' }))
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()
    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))

    expect(fetchMock.mock.calls).toHaveLength(1)
    const args = fetchMock.mock.calls[0] as FetchArgs
    expect(args[0]).toBe('/country')
    expect(args[1]?.body).toBeUndefined()
    expect(abortSignalInit(fetchMock)).toBeInstanceOf(AbortSignal)
  })

  it('normalizes a lowercase country from the worker', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ country: 'fr' }))
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', 'FR')
  })

  it('records a null country when the worker is unreachable', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('worker unavailable'))
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', null)
  })

  it('records a null country when the /country request times out', async () => {
    // AbortSignal.timeout uses Node-internal timers that fake timers do not
    // control, so this test runs against wall-clock time.
    vi.useRealTimers()
    const fetchMock = vi.fn(
      (_url: unknown, init?: { signal?: AbortSignal }) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted.', 'AbortError')),
          )
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1), {
      timeout: 4000,
      interval: 100,
    })
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', null)
  })

  it('records a null country when the worker answers with a server error', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ country: 'DZ' }, false))
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', null)
  })

  it('records a null country for an HTML fallback response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(brokenJsonResponse())
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', null)
  })

  it('records a null country for invalid country payloads', async () => {
    for (const payload of [
      { country: null },
      { country: 42 },
      { country: 'DZA' },
      { country: 'x1' },
      {},
      'DZ',
    ] as const) {
      const fetchMock = vi.fn().mockResolvedValue(jsonResponse(payload))
      vi.stubGlobal('fetch', fetchMock)
      recordSpy.mockClear()
      resetSiteVisitTracking()
      window.sessionStorage.clear()

      trackSiteVisit()
      await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
      expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', null)
    }
  })

  it('still dedupes once per Algiers day including the async country round-trip', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ country: 'DZ' }))
    vi.stubGlobal('fetch', fetchMock)

    trackSiteVisit()
    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(fetchMock).toHaveBeenCalledTimes(1)

    trackSiteVisit()
    expect(recordSpy).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    vi.setSystemTime(new Date(NEXT_DAY_ISO))
    trackSiteVisit()
    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(2))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('records a null country when the RPC fails, exactly once', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ country: 'FR' }))
    vi.stubGlobal('fetch', fetchMock)
    recordSpy.mockRejectedValue(new Error('rpc down'))

    trackSiteVisit()

    await vi.waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1))
    expect(recordSpy).toHaveBeenCalledWith('visitor-uuid-1', 'FR')
    expect(() => trackSiteVisit()).not.toThrow()
  })
})