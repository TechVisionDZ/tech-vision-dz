import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { NoorPrivacyPage } from '../pages/NoorPrivacyPage'
import { noorRelease } from '../lib/noor-release'
import { NOOR_PRIVACY_PATH } from '../lib/noor-routes'

function LocationProbe() {
  const location = useLocation()
  return <span data-testid="location">{location.pathname}</span>
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={[NOOR_PRIVACY_PATH]}>
      <NoorPrivacyPage />
      <LocationProbe />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('NoorPrivacyPage (/Noor/Privacy)', () => {
  it('renders Arabic first with lang="ar", RTL and the exact contact email', () => {
    renderPage()

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'سياسة خصوصية NOOR',
    })
    const article = screen.getByRole('article')

    expect(heading).toBeInTheDocument()
    expect(article).toHaveAttribute('lang', 'ar')
    expect(article).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.title).toBe('سياسة خصوصية NOOR | TECH VISION DZ')
    expect(
      screen.getByRole('link', { name: 'noor@techvisiondz.com' }),
    ).toHaveAttribute('href', 'mailto:noor@techvisiondz.com')
  })

  it('switches to English in place, updates document lang/dir, preserves the route and moves focus', async () => {
    renderPage()
    const arabicButton = screen.getByRole('button', { name: 'العربية' })
    const englishButton = screen.getByRole('button', { name: 'English' })

    expect(arabicButton).toHaveAttribute('aria-pressed', 'true')
    expect(englishButton).toHaveAttribute('aria-pressed', 'false')
    expect(arabicButton).toHaveAttribute('type', 'button')
    expect(englishButton).toHaveAttribute('type', 'button')

    fireEvent.click(englishButton)

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
      expect(document.documentElement.dir).toBe('rtl')
    })

    const article = screen.getByRole('article')
    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'NOOR Privacy Policy',
    })
    expect(article).toHaveAttribute('lang', 'en')
    expect(article).toHaveAttribute('dir', 'ltr')
    expect(document.title).toBe('NOOR Privacy Policy | TECH VISION DZ')
    expect(screen.getByRole('button', { name: 'العربية' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await waitFor(() => {
      expect(document.activeElement).toBe(heading)
    })
    expect(screen.getByTestId('location')).toHaveTextContent(NOOR_PRIVACY_PATH)
    expect(
      screen.getByRole('link', { name: 'noor@techvisiondz.com' }),
    ).toHaveAttribute('href', 'mailto:noor@techvisiondz.com')
  })

  it('uses the current generated release version in both languages', async () => {
    renderPage()
    expect(screen.getByRole('article').textContent).toContain(
      `الإصدار ${noorRelease.version}`,
    )

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
    })
    expect(screen.getByRole('article').textContent).toContain(
      `version ${noorRelease.version}`,
    )
  })

  it('contains no repository, account, profile or source-code links', () => {
    renderPage()

    const hrefs = Array.from(document.querySelectorAll('a'), (link) =>
      link.getAttribute('href'),
    )
    expect(hrefs).toHaveLength(1)
    expect(hrefs[0]).toBe('mailto:noor@techvisiondz.com')
    expect(hrefs.some((href) => /github/i.test(href ?? ''))).toBe(false)
    expect(
      hrefs.some((href) => /github\.com\/TechVisionDZ|source|blob|tree|releases/i.test(href ?? '')),
    ).toBe(false)
  })

  it('discloses the prayer alert and update-install permissions', async () => {
    renderPage()
    const arabicText = screen.getByRole('article').textContent ?? ''
    expect(arabicText).toContain('SCHEDULE_EXACT_ALARM')
    expect(arabicText).toContain('USE_EXACT_ALARM')
    expect(arabicText).toContain('POST_NOTIFICATIONS')
    expect(arabicText).toContain('RECEIVE_BOOT_COMPLETED')
    expect(arabicText).toContain('REQUEST_INSTALL_PACKAGES')
    expect(arabicText).toContain('ACCESS_NETWORK_STATE')
    expect(arabicText).not.toContain('noor_update.apk')

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
    })
    const englishText = screen.getByRole('article').textContent ?? ''
    expect(englishText).toContain('SCHEDULE_EXACT_ALARM')
    expect(englishText).toContain('POST_NOTIFICATIONS')
    expect(englishText).toContain('REQUEST_INSTALL_PACKAGES')
    expect(englishText).toContain('Prayer Alerts, Adhan and Permissions')
    expect(englishText).not.toContain('noor_update.apk')
  })

  it('uses the /Noor/Privacy canonical without hreflang alternates', () => {
    renderPage()

    const canonical = document.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toMatch(/\/Noor\/Privacy$/)
    expect(
      document.querySelectorAll('link[rel="alternate"][hreflang]'),
    ).toHaveLength(0)

    const scripts = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    )
    const breadcrumb = scripts
      .map((s) => JSON.parse(s.textContent ?? '{}') as Record<string, unknown>)
      .find((parsed) => parsed['@type'] === 'BreadcrumbList')
    expect(breadcrumb).toBeTruthy()
  })

  it('discloses the verified local data, network recipients and update checks in Arabic', () => {
    renderPage()
    const text = screen.getByRole('article').textContent ?? ''

    expect(text).toContain('quran_user_state.db')
    expect(text).toContain('noor_practice_state.db')
    expect(text).toContain('الإحداثيات اليدوية')
    expect(text).toContain('file/datastore/')
    expect(text).toContain('api.aladhan.com')
    expect(text).toContain('everyayah.com')
    expect(text).toContain('Play Services Fused Location Provider')
    expect(text).toContain('30 يومًا')
    expect(text).toContain('SCHEDULE_EXACT_ALARM')
    expect(text).not.toContain('noor_update.apk')
    expect(text).toContain('لا يتضمن NOOR نظام حسابات')
    expect(text).toContain('إذن الإشعارات')
    expect(text).toContain('api.github.com')
    expect(text).toContain('noor-update.json')
    expect(text).toContain('شهادة التوقيع')
    expect(text).toContain('لا يطلب أي إذن OAuth')
    expect(text).toContain('Gmail')
    expect(text).toContain('Google Drive')
    expect(text).toContain('noor@techvisiondz.com')
    expect(text).toContain('techvision.noor')
    expect(text).not.toContain('com.noor.islamic')
  })

  it('publishes the same verified disclosures in English', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'English' }))

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
    })

    const text = screen.getByRole('article').textContent ?? ''
    expect(text).toContain('quran_user_state.db')
    expect(text).toContain('noor_practice_state.db')
    expect(text).toContain('manual coordinates')
    expect(text).toContain('file/datastore/')
    expect(text).toContain('api.aladhan.com')
    expect(text).toContain('everyayah.com')
    expect(text).toContain('Fused Location Provider')
    expect(text).toContain('30 days')
    expect(text).toContain('SCHEDULE_EXACT_ALARM')
    expect(text).not.toContain('noor_update.apk')
    expect(text).toContain('no account system')
    expect(text).toContain('api.github.com')
    expect(text).toContain('noor-update.json')
    expect(text).toContain('Google OAuth permission')
    expect(text).toContain('Gmail')
    expect(text).toContain('Google Drive')
    expect(text).toContain('noor@techvisiondz.com')
    expect(text).toContain('techvision.noor')
    expect(text).not.toContain('com.noor.islamic')
  })
})
