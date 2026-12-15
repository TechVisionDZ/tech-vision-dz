import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PrayerTimesWidget } from '../components/PrayerTimesWidget'

const { geoMock, loadMock } = vi.hoisted(() => ({
  geoMock: vi.fn(),
  loadMock: vi.fn(),
}))

vi.mock('../lib/geo', () => ({
  getVisitorGeo: (...args: unknown[]) => geoMock(...args),
}))

vi.mock('../lib/prayer-times', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/prayer-times')>()
  return {
    ...actual,
    loadPrayerTimes: (...args: unknown[]) => loadMock(...args),
  }
})

const ALGIERS_GEO = {
  country: 'DZ',
  city: 'Algiers',
  region: 'Alger',
  latitude: 36.754,
  longitude: 3.059,
  timezone: 'Africa/Algiers',
}

function makePayload(input: {
  timeZone: string
  date: { year: number; month: number; day: number }
}) {
  const isTomorrow = input.date.day === 14
  return {
    payload: {
      timings: {
        fajr: isTomorrow ? '05:20' : '05:30',
        dhuhr: '12:40',
        asr: '15:50',
        maghrib: '18:15',
        isha: '19:45',
      },
      timeZone: input.timeZone,
    },
    fromCache: false,
  }
}

function renderWidget(lang = 'ar') {
  return render(<PrayerTimesWidget lang={lang} />)
}

describe('Homepage prayer-times widget', () => {
  let originalGeolocation: PropertyDescriptor | undefined

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-12-13T10:00:00Z'))
    localStorage.clear()
    sessionStorage.clear()
    originalGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation')
    Reflect.deleteProperty(navigator, 'geolocation')
    geoMock.mockReset()
    loadMock.mockReset()
    geoMock.mockResolvedValue(ALGIERS_GEO)
    loadMock.mockImplementation(async (input: never) => makePayload(input))
  })

  afterEach(() => {
    vi.useRealTimers()
    if (originalGeolocation) {
      Object.defineProperty(navigator, 'geolocation', originalGeolocation)
    } else {
      Reflect.deleteProperty(navigator, 'geolocation')
    }
  })

  it('uses the edge geo fallback and shows five prayers without manual controls', async () => {
    renderWidget()

    expect((await screen.findAllByText(/Algiers/)).length).toBeGreaterThan(0)
    expect(screen.getByText('Africa/Algiers')).toBeInTheDocument()
    for (const prayer of ['الفجر (Al-Fajr / As-Subh)', 'الظهر', 'العصر', 'المغرب', 'العشاء']) {
      expect(screen.getAllByText(prayer).length).toBeGreaterThan(0)
    }
    expect(screen.getByRole('timer').textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/)
    expect(document.querySelectorAll('.prayer-home__item.is-next')).toHaveLength(1)
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /اختيار|مدينة|طريقة الحساب/ })).not.toBeInTheDocument()
    expect(loadMock).toHaveBeenCalledTimes(1)
    expect(loadMock.mock.calls[0][0]).toMatchObject({
      latitude: 36.754,
      longitude: 3.059,
      timeZone: 'Africa/Algiers',
      method: 'MWL',
      school: 'standard',
    })
  })

  it('prefers rounded browser geolocation over the IP fallback', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => {
          success({
            coords: {
              latitude: 36.753812345678,
              longitude: 3.058765432109,
              accuracy: 10,
              altitude: null,
              altitudeAccuracy: null,
              heading: null,
              speed: null,
              toJSON: () => ({}),
            },
            timestamp: Date.now(),
            toJSON: () => ({}),
          })
        },
      },
    })

    renderWidget('en')

    await screen.findByText('Next prayer')
    expect(geoMock).not.toHaveBeenCalled()
    expect(loadMock).toHaveBeenCalledTimes(1)
    expect(loadMock.mock.calls[0][0]).toMatchObject({
      latitude: 36.754,
      longitude: 3.059,
    })
  })

  it('falls back to IP geolocation when the browser denies location', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (
          _success: PositionCallback,
          failure: PositionErrorCallback,
        ) => {
          failure({
            code: 1,
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
            message: 'denied',
          } as GeolocationPositionError)
        },
      },
    })

    renderWidget('en')

    expect((await screen.findAllByText(/Algiers/)).length).toBeGreaterThan(0)
    expect(geoMock).toHaveBeenCalledTimes(1)
  })

  it('offers a retry when no location source is available', async () => {
    geoMock.mockResolvedValue({
      country: null,
      city: null,
      region: null,
      latitude: null,
      longitude: null,
      timezone: null,
    })

    renderWidget()

    expect(
      await screen.findByText(/تعذّر تحديد موقعك حالياً/),
    ).toBeInTheDocument()
    expect(loadMock).not.toHaveBeenCalled()

    geoMock.mockResolvedValue(ALGIERS_GEO)
    fireEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))

    expect((await screen.findAllByText(/Algiers/)).length).toBeGreaterThan(0)
    expect(geoMock).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['ar', 'مواقيت الصلاة', 'rtl', 'الظهر'],
    ['en', 'Prayer Times', 'ltr', 'Dhuhr'],
    ['fr', 'Heures de prière', 'ltr', 'Dhuhr'],
    ['ru', 'Время молитв', 'ltr', 'Зухр'],
  ] as const)('localizes the %s widget', async (lang, title, dir, dhuhr) => {
    const { container } = renderWidget(lang)

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
    await screen.findByRole('timer')
    expect(container.querySelector('.prayer-home')).toHaveAttribute('dir', dir)
    expect(screen.getAllByText(dhuhr).length).toBeGreaterThan(0)
  })

  it('loads the next local day at midnight without a manual refresh', async () => {
    vi.setSystemTime(new Date('2026-12-13T22:59:30Z'))
    renderWidget('en')

    await screen.findAllByText(/Algiers/)
    expect(loadMock.mock.calls.some(([input]) => input.date.day === 13)).toBe(true)
    const callsBeforeMidnight = loadMock.mock.calls.length

    await act(async () => {
      vi.advanceTimersByTime(31_000)
    })

    await waitFor(() => expect(loadMock.mock.calls.length).toBeGreaterThan(callsBeforeMidnight))
    expect(document.querySelector('.prayer-home__date')?.textContent).toContain('14')
    expect(loadMock.mock.calls.at(-1)?.[0]).toMatchObject({ date: { day: 14 } })
  })
})
