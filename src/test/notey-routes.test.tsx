import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Outlet } from 'react-router-dom'
import App from '../App'
import { NoteyPrivacyPage } from '../pages/NoteyPrivacyPage'
import { noteyRelease } from '../lib/notey-release'
import { NOTEY_HOME_PATH, NOTEY_PRIVACY_PATH } from '../lib/notey-routes'

vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  SUPABASE_CONFIG_ERROR: '',
  supabase: {},
}))

vi.mock('../lib/AuthProvider', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock('../lib/SavedArticlesProvider', () => ({
  SavedArticlesProvider: ({ children }: { children: ReactNode }) => (
    <>{children}</>
  ),
}))

vi.mock('../layouts/PublicLayout', () => ({
  PublicLayout: () => (
    <div data-testid="public-layout">
      <Outlet />
    </div>
  ),
}))

function renderAt(path: string) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

function renderedHrefs() {
  return Array.from(document.querySelectorAll('a'), (link) =>
    link.getAttribute('href'),
  )
}

beforeEach(() => {
  window.history.pushState({}, '', '/')
})

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  window.history.pushState({}, '', '/')
})

describe('Notey release metadata', () => {
  it('uses the verified 2.0.0 GitHub release identity', () => {
    expect(NOTEY_HOME_PATH).toBe('/Notey')
    expect(NOTEY_PRIVACY_PATH).toBe('/Notey/Privacy')
    expect(noteyRelease.version).toBe('2.0.0')
    expect(noteyRelease.versionCode).toBe(8)
    expect(noteyRelease.packageName).toBe('com.techvisiondz.notey')
    expect(noteyRelease.minSdk).toBe(36)
    expect(noteyRelease.apkAssetName).toBe('Notey-v2.0.0-release.apk')
    expect(noteyRelease.releaseAssetUrl).toBe(
      'https://github.com/TechVisionDZ/notey/releases/download/v2.0.0/Notey-v2.0.0-release.apk',
    )
    expect(noteyRelease.releaseUrl).toBe(
      'https://github.com/TechVisionDZ/notey/releases/tag/v2.0.0',
    )
    expect(noteyRelease.sha256).toBe(
      'C971521093DEA1B6F309BC6CC9482224DEE8E02606CA3B0BE13D526A9EF40F14',
    )
  })
})

describe('App exact Notey routing', () => {
  it('serves the Notey landing page at /Notey', async () => {
    renderAt('/Notey')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Notey — دفتر ملاحظاتك الهادئ',
      }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('public-layout')).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/Notey$/)

    const downloads = screen.getAllByRole('link', {
      name: 'تحميل Notey 2.0.0 (APK)',
    })
    expect(downloads.length).toBeGreaterThanOrEqual(2)
    for (const download of downloads) {
      expect(download).toHaveAttribute('href', noteyRelease.releaseAssetUrl)
      expect(download).toHaveAttribute('download')
    }
    // The GitHub release page keeps the authentication gate; the APK does not.
    expect(
      renderedHrefs().filter((href) => href === '/go/release/notey-android')
        .length,
    ).toBeGreaterThanOrEqual(2)
    expect(
      renderedHrefs().some((href) => href?.includes('/releases/tag/')),
    ).toBe(false)
  })

  it('keeps the APK download public without a login redirect', async () => {
    renderAt('/Notey')

    const download = (
      await screen.findAllByRole('link', { name: 'تحميل Notey 2.0.0 (APK)' })
    )[0]
    expect(download).toHaveAttribute('href', noteyRelease.releaseAssetUrl)
    expect(download.getAttribute('href')).not.toContain('/go/release/')
    expect(window.location.pathname).toBe('/Notey')
  })

  it('serves the Notey privacy policy at /Notey/Privacy', async () => {
    renderAt('/Notey/Privacy')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'سياسة خصوصية Notey',
      }),
    ).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/Notey\/Privacy$/)
    expect(
      screen.getByRole('link', { name: 'privacy@techvisiondz.com' }),
    ).toHaveAttribute('href', 'mailto:privacy@techvisiondz.com')
    expect(screen.getByText(/com\.techvisiondz\.notey/)).toBeInTheDocument()
  })

  it.each([
    ['/Notey', 'Notey — دفتر ملاحظاتك الهادئ'],
    ['/Notey/Privacy', 'سياسة خصوصية Notey'],
  ])(
    'resolves %s again on a fresh mount (direct navigation / refresh)',
    async (path, heading) => {
      renderAt(path)
      expect(
        await screen.findByRole('heading', { level: 1, name: heading }),
      ).toBeInTheDocument()

      cleanup()
      document.head.innerHTML = ''
      renderAt(path)
      expect(
        await screen.findByRole('heading', { level: 1, name: heading }),
      ).toBeInTheDocument()
    },
  )
})

describe('Notey privacy policy', () => {
  it('renders all eleven policy sections and the effective date', () => {
    render(
      <MemoryRouter initialEntries={['/Notey/Privacy']}>
        <NoteyPrivacyPage />
      </MemoryRouter>,
    )

    expect(document.querySelectorAll('div.notey-policy__body > section')).toHaveLength(11)
    expect(screen.getByText(/10 ديسمبر 2026/)).toBeInTheDocument()
    expect(screen.getByText('notey_database')).toBeInTheDocument()
    expect(screen.getByText(/allowBackup/)).toBeInTheDocument()
    expect(screen.getByText(/POST_NOTIFICATIONS/)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'الأذونات وأغراضها' }),
    ).toBeInTheDocument()
  })

  it('switches the policy to English without changing the canonical URL', async () => {
    render(
      <MemoryRouter initialEntries={['/Notey/Privacy']}>
        <NoteyPrivacyPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Notey Privacy Policy',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Permissions and their purposes' }),
    ).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/Notey\/Privacy$/)
  })
})
