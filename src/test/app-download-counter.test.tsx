import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AppPage } from '../pages/AppPage'
import { appRelease } from '../lib/app-release'

const { getTotalSpy, recordSpy } = vi.hoisted(() => ({
  getTotalSpy: vi.fn(),
  recordSpy: vi.fn(),
}))

vi.mock('../lib/supabase/queries/appDownloadStats', () => ({
  APP_DOWNLOAD_STATS_KEY: 'tech-vision-dz-android',
  getAppDownloadTotal: getTotalSpy,
  recordAppDownload: recordSpy,
}))

vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: {},
}))

const STABLE_APK_URL =
  'https://github.com/nnou64396/tech-vision-dz-android/releases/latest/download/app-release.apk'

afterEach(() => {
  cleanup()
  getTotalSpy.mockReset()
  recordSpy.mockReset()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPage (official /app landing page) — download counter', () => {
  it('still points the download CTA at the official stable GitHub APK', async () => {
    getTotalSpy.mockResolvedValue(1248)
    render(<AppPage />)
    const cta = screen.getByRole('link', { name: 'تحميل التطبيق الرسمي' })
    expect(cta.getAttribute('href')).toBe(STABLE_APK_URL)
    expect(cta.getAttribute('href')).toBe(appRelease.downloadUrl)
    expect(cta.getAttribute('href')).not.toContain('/go/d/')
    await screen.findByText('1,248')
  })

  it('shows a loading placeholder before the total arrives', async () => {
    let resolveTotal: (value: number | null) => void = () => undefined
    getTotalSpy.mockReturnValue(
      new Promise<number | null>((resolve) => {
        resolveTotal = resolve
      }),
    )
    render(<AppPage />)
    expect(screen.getByText('…')).toBeTruthy()

    await act(async () => {
      resolveTotal(1248)
    })
    expect(await screen.findByText('1,248')).toBeInTheDocument()
    expect(screen.queryByText('…')).toBeNull()
  })

  it('renders the total from Supabase underneath the download button', async () => {
    getTotalSpy.mockResolvedValue(1248)
    render(<AppPage />)
    const count = await screen.findByText('1,248')
    expect(count).toBeInTheDocument()
    expect(count.getAttribute('dir')).toBe('ltr')
    // Directly under the download CTA, inside the hero actions block.
    const cta = screen.getByRole('link', { name: 'تحميل التطبيق الرسمي' })
    expect(cta.closest('.app-hero__actions')).toBeTruthy()
  })

  it('records exactly one download event when the download action is activated', async () => {
    getTotalSpy.mockResolvedValue(1248)
    recordSpy.mockResolvedValue(undefined)
    render(<AppPage />)
    await screen.findByText('1,248')

    const cta = screen.getByRole('link', { name: 'تحميل التطبيق الرسمي' })
    fireEvent.click(cta)

    expect(recordSpy).toHaveBeenCalledTimes(1)
  })

  it('does not record a download merely because the page rendered', async () => {
    getTotalSpy.mockResolvedValue(1248)
    render(<AppPage />)
    await screen.findByText('1,248')
    expect(recordSpy).not.toHaveBeenCalled()
  })

  it('shows no number when the stats cannot be loaded', async () => {
    getTotalSpy.mockResolvedValue(null)
    render(<AppPage />)
    expect(await screen.findByRole('link', { name: 'تحميل التطبيق الرسمي' })).toBeTruthy()
    expect(screen.queryByText('1,248')).toBeNull()
    expect(screen.queryByText('…')).toBeNull()
  })

  it('still renders the download CTA when the stats fetch rejects', async () => {
    getTotalSpy.mockRejectedValue(new Error('network down'))
    render(<AppPage />)
    const cta = await screen.findByRole('link', { name: 'تحميل التطبيق الرسمي' })
    expect(cta.getAttribute('href')).toBe(STABLE_APK_URL)
    expect(screen.queryByText('1,248')).toBeNull()
  })
})