import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addDays,
  buildPrayerEntries,
  fetchPrayerTimes,
  findNextPrayer,
  formatApiDate,
  formatCountdown,
  getDatePartsInTimeZone,
  loadPrayerTimes,
  parseAladhanTimings,
  prayerCacheKey,
  PrayerTimesError,
  readCachedPrayerTimes,
  roundCoordinate,
  writeCachedPrayerTimes,
  zonedTimeToUtc,
  type Timings,
} from '../lib/prayer-times'

const TIMINGS: Timings = {
  fajr: '05:12',
  dhuhr: '12:30',
  asr: '15:45',
  maghrib: '18:10',
  isha: '19:40',
}

function aladhanPayload(timeZone = 'Europe/Paris') {
  return {
    code: 200,
    status: 'OK',
    data: {
      timings: {
        Fajr: '05:12 (CET)',
        Sunrise: '06:40 (CET)',
        Dhuhr: '12:30 (CET)',
        Asr: '15:45 (CET)',
        Maghrib: '18:10 (CET)',
        Isha: '19:40 (CET)',
      },
      meta: { timezone: timeZone },
    },
  }
}

function baseInput(overrides: Partial<Parameters<typeof fetchPrayerTimes>[0]> = {}) {
  return {
    latitude: 36.754,
    longitude: 3.059,
    timeZone: 'Africa/Algiers',
    date: { year: 2026, month: 12, day: 13 },
    method: 'MWL' as const,
    school: 'standard' as const,
    ...overrides,
  }
}

describe('parseAladhanTimings', () => {
  it('validates and normalizes the five prayer times', () => {
    expect(parseAladhanTimings(aladhanPayload())).toEqual({
      timings: TIMINGS,
      timeZone: 'Europe/Paris',
    })
  })

  it.each([
    ['missing Asr', { data: { timings: { Fajr: '05:00', Dhuhr: '12:00', Maghrib: '18:00', Isha: '19:00' } } }],
    ['invalid hour', { data: { timings: { ...aladhanPayload().data.timings, Dhuhr: '25:00' } } }],
    ['not an object', 'nope'],
    ['no data', { data: null }],
  ])('rejects malformed payloads: %s', (_label, payload) => {
    expect(() => parseAladhanTimings(payload)).toThrow(PrayerTimesError)
  })
})

describe('timezone helpers', () => {
  it('derives the local calendar date in the target timezone', () => {
    const instant = new Date('2026-06-15T22:30:00Z')
    expect(getDatePartsInTimeZone(instant, 'Europe/Paris')).toEqual({
      year: 2026,
      month: 6,
      day: 16,
    })
    expect(getDatePartsInTimeZone(instant, 'UTC')).toEqual({
      year: 2026,
      month: 6,
      day: 15,
    })
  })

  it('converts wall-clock times through summer and winter offsets', () => {
    expect(
      zonedTimeToUtc(
        { year: 2026, month: 7, day: 1, hour: 12, minute: 0 },
        'Europe/Paris',
      ).toISOString(),
    ).toBe('2026-07-01T10:00:00.000Z')
    expect(
      zonedTimeToUtc(
        { year: 2026, month: 1, day: 15, hour: 12, minute: 0 },
        'Europe/Paris',
      ).toISOString(),
    ).toBe('2026-01-15T11:00:00.000Z')
  })

  it('handles the spring-forward transition without a fixed offset', () => {
    // 2026-03-29: Paris moves from UTC+1 to UTC+2 at 02:00 local.
    expect(
      zonedTimeToUtc(
        { year: 2026, month: 3, day: 29, hour: 4, minute: 0 },
        'Europe/Paris',
      ).toISOString(),
    ).toBe('2026-03-29T02:00:00.000Z')
  })

  it('formats the API date and advances days across month ends', () => {
    expect(formatApiDate({ year: 2026, month: 12, day: 13 })).toBe('13-12-2026')
    expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    })
  })
})

describe('next prayer and countdown', () => {
  const date = { year: 2026, month: 12, day: 13 }
  const entries = buildPrayerEntries(TIMINGS, date, 'UTC')

  it('builds absolute instants for every prayer', () => {
    expect(entries.map((entry) => entry.at.toISOString())).toEqual([
      '2026-12-13T05:12:00.000Z',
      '2026-12-13T12:30:00.000Z',
      '2026-12-13T15:45:00.000Z',
      '2026-12-13T18:10:00.000Z',
      '2026-12-13T19:40:00.000Z',
    ])
  })

  it('selects the next prayer before Fajr, between prayers and after Isha', () => {
    expect(
      findNextPrayer(entries, null, new Date('2026-12-13T04:00:00Z'))?.key,
    ).toBe('fajr')
    expect(
      findNextPrayer(entries, null, new Date('2026-12-13T13:00:00Z'))?.key,
    ).toBe('asr')
    expect(
      findNextPrayer(
        entries,
        new Date('2026-12-14T05:05:00Z'),
        new Date('2026-12-13T21:00:00Z'),
      ),
    ).toEqual({ key: 'fajr', at: new Date('2026-12-14T05:05:00Z') })
    expect(
      findNextPrayer(entries, null, new Date('2026-12-13T21:00:00Z')),
    ).toBeNull()
  })

  it('clamps and pads the countdown', () => {
    expect(formatCountdown(-5000)).toBe('00:00:00')
    expect(formatCountdown(59_000)).toBe('00:00:59')
    expect(formatCountdown(3_723_000)).toBe('01:02:03')
  })
})

describe('cache', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('round-trips a cached payload and expires it after the TTL', () => {
    const key = `test:${Math.random()}`
    const nowSpy = vi.spyOn(Date, 'now')
    nowSpy.mockReturnValue(1_000)
    writeCachedPrayerTimes(key, {
      timings: TIMINGS,
      timeZone: 'UTC',
      fetchedAt: 1_000,
    })
    expect(readCachedPrayerTimes(key)).toMatchObject({ timings: TIMINGS })

    nowSpy.mockReturnValue(1_000 + 13 * 60 * 60 * 1000)
    expect(readCachedPrayerTimes(key)).toBeNull()
    nowSpy.mockRestore()
  })

  it('falls back to memory when storage throws', () => {
    const original = Storage.prototype.setItem
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const key = `test:${Math.random()}`
    writeCachedPrayerTimes(key, {
      timings: TIMINGS,
      timeZone: 'UTC',
      fetchedAt: Date.now(),
    })
    expect(readCachedPrayerTimes(key)).toMatchObject({ timings: TIMINGS })
    spy.mockRestore()
    Storage.prototype.setItem = original
  })

  it('composes a key from rounded coordinates, date, timezone and settings', () => {
    const base = prayerCacheKey(
      36.75382,
      3.0588,
      { year: 2026, month: 12, day: 13 },
      'Africa/Algiers',
      'MWL',
      'standard',
    )
    const same = prayerCacheKey(
      36.75361,
      3.0587,
      { year: 2026, month: 12, day: 13 },
      'Africa/Algiers',
      'MWL',
      'standard',
    )
    const otherMethod = prayerCacheKey(
      36.75382,
      3.0588,
      { year: 2026, month: 12, day: 13 },
      'Africa/Algiers',
      'ISNA',
      'standard',
    )
    expect(base).toBe(same)
    expect(otherMethod).not.toBe(base)
    expect(base).toContain('36.754')
    expect(base).toContain('3.059')
  })
})

describe('coordinate privacy rounding', () => {
  it('rounds positive and negative coordinates to three decimals', () => {
    expect(roundCoordinate(36.753812345678)).toBe(36.754)
    expect(roundCoordinate(3.058765432109)).toBe(3.059)
    expect(roundCoordinate(-0.633147)).toBe(-0.633)
  })
})

describe('fetchPrayerTimes', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('requests the documented API URL with method, school and timezone', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(aladhanPayload()), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const payload = await fetchPrayerTimes(baseInput())
    expect(payload.timings).toEqual(TIMINGS)
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toContain('https://api.aladhan.com/v1/timings/13-12-2026')
    expect(url).toContain('method=3')
    expect(url).toContain('school=0')
    expect(url).toContain('timezonestring=Africa%2FAlgiers')
    expect(url).toContain('latitude=36.754')
  })

  it('rounds high-precision coordinates before sending them to AlAdhan', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(aladhanPayload()), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await fetchPrayerTimes(
      baseInput({
        latitude: 36.753812345678,
        longitude: 3.058765432109,
      }),
    )

    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toContain('latitude=36.754')
    expect(url).toContain('longitude=3.059')
    expect(url).not.toContain('36.753812345678')
    expect(url).not.toContain('3.058765432109')
  })

  it('maps HTTP failures, network failures and timeouts to typed errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('nope', { status: 500 })),
    )
    await expect(fetchPrayerTimes(baseInput())).rejects.toMatchObject({
      kind: 'http',
    })

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('down')))
    await expect(fetchPrayerTimes(baseInput())).rejects.toMatchObject({
      kind: 'network',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            )
          }),
      ),
    )
    await expect(
      fetchPrayerTimes(baseInput({ timeoutMs: 10 })),
    ).rejects.toMatchObject({ kind: 'timeout' })
  })
})

describe('loadPrayerTimes', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('serves a warm cache without a second network call', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(aladhanPayload()), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const input = baseInput({
      latitude: 10 + Math.random(),
      longitude: 20 + Math.random(),
    })
    const first = await loadPrayerTimes(input)
    const second = await loadPrayerTimes(input)

    expect(first.fromCache).toBe(false)
    expect(second.fromCache).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(second.payload.timings).toEqual(TIMINGS)
  })

  it('uses the same rounded coordinates for the cache key and the request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(aladhanPayload()), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const input = baseInput({
      latitude: 36.753812345678,
      longitude: 3.058765432109,
    })
    await loadPrayerTimes(input)

    const url = String(fetchMock.mock.calls[0][0])
    const roundedKey = prayerCacheKey(
      36.754,
      3.059,
      input.date,
      input.timeZone,
      input.method,
      input.school,
    )
    expect(sessionStorage.getItem(roundedKey)).not.toBeNull()
    expect(url).toContain('latitude=36.754')
    expect(url).toContain('longitude=3.059')
    expect(url).not.toContain('36.753812345678')
    expect(url).not.toContain('3.058765432109')
  })
})
