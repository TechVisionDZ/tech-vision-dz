import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { AdminSiteAnalyticsPage } from '../admin/pages/AdminSiteAnalyticsPage'

const { statsMock, dailyMock, countriesMock } = vi.hoisted(() => ({
  statsMock: vi.fn(),
  dailyMock: vi.fn(),
  countriesMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries/siteAnalytics', () => ({
  getSiteVisitStats: statsMock,
  getSiteVisitDaily: dailyMock,
  getSiteVisitCountries: countriesMock,
}))

const STATS = {
  today: 12,
  yesterday: 9,
  last_7_days: 45,
  last_30_days: 120,
  unique_visitors_30d: 80,
  lifetime: 500,
}

const DAILY = [
  { day: '2026-09-27', visitors: 4 },
  { day: '2026-09-28', visitors: 12 },
]

const COUNTRIES = [
  { country_code: 'DZ', visitors: 10, total: 15 },
  { country_code: 'FR', visitors: 5, total: 15 },
]

function renderPage() {
  statsMock.mockResolvedValue(STATS)
  dailyMock.mockResolvedValue(DAILY)
  countriesMock.mockResolvedValue(COUNTRIES)
  return render(<AdminSiteAnalyticsPage />)
}

describe('AdminSiteAnalyticsPage', () => {
  beforeEach(() => {
    statsMock.mockReset()
    dailyMock.mockReset()
    countriesMock.mockReset()
  })

  it('renders the six KPI cards from get_site_visit_stats', async () => {
    renderPage()
    await screen.findByText('500')

    expect(screen.getByText('اليوم').closest('.admin-stat-card')).toHaveTextContent('12')
    expect(screen.getByText('أمس').closest('.admin-stat-card')).toHaveTextContent('9')
    expect(screen.getByText('آخر 7 أيام').closest('.admin-stat-card')).toHaveTextContent('45')
    expect(screen.getByText('آخر 30 يوم').closest('.admin-stat-card')).toHaveTextContent('120')
    expect(screen.getByText('زوار فريدون (آخر 30 يوم)').closest('.admin-stat-card')).toHaveTextContent('80')
    expect(screen.getByText('الإجمالي').closest('.admin-stat-card')).toHaveTextContent('500')
    expect(statsMock).toHaveBeenCalledTimes(1)
  })

  it('renders daily bars with the ISO day, Arabic date, count and max scale', async () => {
    const view = renderPage()
    const iso = await screen.findByText('2026-09-28')

    const item = iso.closest('li')
    expect(item).not.toBeNull()
    expect(item).toHaveTextContent('12')
    expect(item).toHaveTextContent('2026-09-28')

    expect(screen.getByText(/أعلى قيمة: 12/)).toBeInTheDocument()

    const fills = view.container.querySelectorAll('.admin-visit-bars__fill')
    expect(fills.length).toBe(2)
    expect((fills[1] as HTMLElement).style.getPropertyValue('inline-size')).toBe('100%')
    expect((fills[0] as HTMLElement).style.getPropertyValue('inline-size')).toBe('33%')
  })

  it('renders equal bars when every day has the same visitor count', async () => {
    dailyMock.mockResolvedValue([
      { day: '2026-09-27', visitors: 12 },
      { day: '2026-09-28', visitors: 12 },
    ])
    statsMock.mockResolvedValue(STATS)
    countriesMock.mockResolvedValue(COUNTRIES)

    const view = render(<AdminSiteAnalyticsPage />)
    await screen.findByText('2026-09-27')
    const fills = view.container.querySelectorAll('.admin-visit-bars__fill')
    expect(fills.length).toBe(2)
    expect((fills[0] as HTMLElement).style.getPropertyValue('inline-size')).toBe('100%')
    expect((fills[1] as HTMLElement).style.getPropertyValue('inline-size')).toBe('100%')
  })

  it('renders a single full bar for a one-day window', async () => {
    dailyMock.mockResolvedValue([{ day: '2026-09-28', visitors: 4 }])
    statsMock.mockResolvedValue(STATS)
    countriesMock.mockResolvedValue(COUNTRIES)

    const view = render(<AdminSiteAnalyticsPage />)
    await screen.findByText('2026-09-28')
    const fills = view.container.querySelectorAll('.admin-visit-bars__fill')
    expect(fills.length).toBe(1)
    expect((fills[0] as HTMLElement).style.getPropertyValue('inline-size')).toBe('100%')
  })

  it('shows an empty message instead of a chart of zero-height bars', async () => {
    dailyMock.mockResolvedValue([
      { day: '2026-09-27', visitors: 0 },
      { day: '2026-09-28', visitors: 0 },
    ])
    statsMock.mockResolvedValue(STATS)
    countriesMock.mockResolvedValue(COUNTRIES)

    render(<AdminSiteAnalyticsPage />)
    expect(
      await screen.findByText('لا توجد زيارات مسجلة في آخر 30 يوماً.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('2026-09-27')).not.toBeInTheDocument()
  })

  it('renders the country table with code, count, percentage and classified total', async () => {
    renderPage()
    await screen.findByText('DZ')

    expect(screen.getByText('إجمالي الزيارات المصنّفة: 15')).toBeInTheDocument()
    const dzRow = screen.getByText('DZ').closest('tr')
    expect(dzRow).toHaveTextContent('10')
    expect(dzRow).toHaveTextContent('67%')
    const frRow = screen.getByText('FR').closest('tr')
    expect(frRow).toHaveTextContent('5')
    expect(frRow).toHaveTextContent('33%')
  })

  it('shows an empty state when country detection is not active', async () => {
    countriesMock.mockResolvedValue([])
    statsMock.mockResolvedValue(STATS)
    dailyMock.mockResolvedValue(DAILY)

    render(<AdminSiteAnalyticsPage />)
    expect(
      await screen.findByText('لا توجد بيانات الدول بعد (تحديد الدولة غير مفعّل).'),
    ).toBeInTheDocument()
  })

  it('shows a loading state while the three blocks are in flight', async () => {
    statsMock.mockReturnValue(new Promise(() => {}))
    dailyMock.mockReturnValue(new Promise(() => {}))
    countriesMock.mockReturnValue(new Promise(() => {}))

    render(<AdminSiteAnalyticsPage />)
    expect(screen.getByText('الملخص')).toBeInTheDocument()
    expect(await screen.findAllByText('جاري التحميل...')).toHaveLength(3)
  })

  it('isolates a failed section and lets the retry recover it', async () => {
    statsMock.mockRejectedValueOnce(new Error('boom')).mockResolvedValue(STATS)
    dailyMock.mockResolvedValue(DAILY)
    countriesMock.mockResolvedValue(COUNTRIES)

    render(<AdminSiteAnalyticsPage />)

    expect(await screen.findByText('تعذر تحميل الملخص.')).toBeInTheDocument()
    expect(screen.getByText('2026-09-28')).toBeInTheDocument()
    expect(screen.getByText('DZ')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByText('500')).toBeInTheDocument()
    expect(screen.queryByText('تعذر تحميل الملخص.')).not.toBeInTheDocument()
  })
})