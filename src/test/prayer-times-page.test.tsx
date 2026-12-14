import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { PrayerTimesPage } from '../pages/PrayerTimesPage'
import { PrayerTimesError } from '../lib/prayer-times'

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

function renderPage(entry = '/prayer-times') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/prayer-times" element={<PrayerTimesPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PrayerTimesPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-12-13T10:00:00Z'))
    localStorage.clear()
    sessionStorage.clear()
    geoMock.mockReset()
    loadMock.mockReset()
    geoMock.mockResolvedValue({
      country: 'DZ',
      city: 'Algiers',
      region: 'Alger',
      latitude: 36.754,
      longitude: 3.059,
      timezone: 'Africa/Algiers',
    })
    loadMock.mockImplementation(async (input: never) => makePayload(input))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the detected country, city, timezone and five prayers without a login gate', async () => {
    renderPage()

    expect(await screen.findByText('Algiers')).toBeInTheDocument()
    expect(screen.getByText('Africa/Algiers')).toBeInTheDocument()
    for (const prayer of ['الفجر (Al-Fajr / As-Subh)', 'الظهر', 'العصر', 'المغرب', 'العشاء']) {
      expect(screen.getAllByText(prayer).length).toBeGreaterThan(0)
    }
    const timer = screen.getByRole('timer')
    expect(timer.textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/)
    expect(screen.queryByRole('link', { name: /تسجيل الدخول/ })).toBeNull()
    expect(loadMock.mock.calls[0][0]).toMatchObject({
      timeZone: 'Africa/Algiers',
      method: 'MWL',
      school: 'standard',
    })
  })

  it('recalculates for a manually selected city and timezone', async () => {
    renderPage()
    await screen.findByText('Algiers')

    fireEvent.change(screen.getByRole('combobox', { name: 'طريقة تحديد الموقع' }), {
      target: { value: 'fr-paris' },
    })

    await waitFor(() =>
      expect(
        loadMock.mock.calls.some(
          ([input]) =>
            input.timeZone === 'Europe/Paris' &&
            Math.round(input.latitude) === 49,
        ),
      ).toBe(true),
    )
  })

  it('passes the selected calculation method and Asr convention to the loader', async () => {
    renderPage()
    await screen.findByText('Algiers')

    fireEvent.change(screen.getByLabelText('طريقة الحساب'), {
      target: { value: 'UmmAlQura' },
    })
    fireEvent.change(screen.getByLabelText('مذهب العصر'), {
      target: { value: 'hanafi' },
    })

    await waitFor(() =>
      expect(
        loadMock.mock.calls.some(
          ([input]) => input.method === 'UmmAlQura' && input.school === 'hanafi',
        ),
      ).toBe(true),
    )
  })

  it('renders a timeout message and retries on request', async () => {
    loadMock.mockRejectedValueOnce(new PrayerTimesError('timeout'))
    loadMock.mockImplementation(async (input: never) => makePayload(input))

    renderPage()

    expect(
      await screen.findByText(/استغرق الطلب وقتاً أطول/),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    await waitFor(() => expect(screen.getByText('Algiers')).toBeInTheDocument())
  })

  it('offers manual selection when the location lookup fails', async () => {
    geoMock.mockResolvedValue({
      country: null,
      city: null,
      region: null,
      latitude: null,
      longitude: null,
      timezone: null,
    })

    renderPage()

    expect(
      await screen.findByText('لم نتمكن من تحديد موقعك'),
    ).toBeInTheDocument()
    expect(loadMock).not.toHaveBeenCalled()

    fireEvent.change(screen.getByRole('combobox', { name: 'طريقة تحديد الموقع' }), {
      target: { value: 'ru-moscow' },
    })
    await waitFor(() =>
      expect(
        loadMock.mock.calls.some(
          ([input]) => input.timeZone === 'Europe/Moscow',
        ),
      ).toBe(true),
    )
  })

  it('explains a denied geolocation prompt and keeps manual selection available', async () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, failure: PositionErrorCallback) => {
        failure({
          code: 1,
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
          message: 'denied',
        } as GeolocationPositionError)
      },
    )
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    })

    renderPage()
    await screen.findByText('Algiers')

    fireEvent.change(screen.getByRole('combobox', { name: 'طريقة تحديد الموقع' }), {
      target: { value: 'gps' },
    })

    expect(
      await screen.findByText(/لم يتم السماح بالوصول إلى موقعك/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'طريقة تحديد الموقع' }),
    ).toBeInTheDocument()
  })

  it('rounds a high-precision GPS fix before loading prayer times', async () => {
    geoMock.mockResolvedValue({
      country: null,
      city: null,
      region: null,
      latitude: null,
      longitude: null,
      timezone: null,
    })
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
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
    })
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    })

    renderPage()
    await screen.findByText('لم نتمكن من تحديد موقعك')

    fireEvent.change(screen.getByRole('combobox', { name: 'طريقة تحديد الموقع' }), {
      target: { value: 'gps' },
    })

    await waitFor(() =>
      expect(
        loadMock.mock.calls.some(
          ([input]) =>
            input.latitude === 36.754 && input.longitude === 3.059,
        ),
      ).toBe(true),
    )
    expect(
      loadMock.mock.calls.every(
        ([input]) =>
          input.latitude !== 36.753812345678 &&
          input.longitude !== 3.058765432109,
      ),
    ).toBe(true)
  })

  it('renders English copy and LTR direction for ?lang=en', async () => {
    const { container } = renderPage('/prayer-times?lang=en')

    expect(
      await screen.findByRole('heading', { name: 'Prayer Times' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Next prayer')).toBeInTheDocument()
    expect(container.querySelector('.prayer-page')).toHaveAttribute('dir', 'ltr')
  })

  it.each(['ar', 'fr', 'ru'] as const)(
    'renders localized prayer labels for %s',
    async (lang) => {
      renderPage(`/prayer-times?lang=${lang}`)
      await screen.findByRole('timer')
      const expected = {
        ar: 'الظهر',
        fr: 'Dhuhr',
        ru: 'Зухр',
      }[lang]
      expect(screen.getAllByText(expected).length).toBeGreaterThan(0)
    },
  )
})
