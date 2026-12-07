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

  it('states the app, package, version and effective date in both languages', async () => {
    renderPage()
    const arabic = screen.getByRole('article').textContent ?? ''
    expect(arabic).toContain(`الإصدار ${noorRelease.version}`)
    expect(arabic).toContain('dz.techvision.noor')
    expect(arabic).toContain('7 ديسمبر 2026')
    expect(arabic).toContain('Android 16 / API 36')

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
    })
    const english = screen.getByRole('article').textContent ?? ''
    expect(english).toContain(`version ${noorRelease.version}`)
    expect(english).toContain('December 7, 2026')
  })

  it('scopes the policy to NOOR and links back to the app page', () => {
    renderPage()

    const hrefs = Array.from(document.querySelectorAll('a'), (link) =>
      link.getAttribute('href'),
    )
    expect(hrefs).toContain('mailto:noor@techvisiondz.com')
    expect(hrefs).toContain('/Noor')
    expect(hrefs.some((href) => /github/i.test(href ?? ''))).toBe(false)
    expect(document.body.textContent).toContain(
      'لا تنطبق هذه السياسة على موقع TECH VISION DZ الإلكتروني',
    )
  })

  it('publishes the verified local data, permission and provider disclosures in Arabic', () => {
    renderPage()
    const text = screen.getByRole('article').textContent ?? ''

    expect(text).toContain('quran_user_state.db')
    expect(text).toContain('noor_practice_state.db')
    expect(text).toContain('quran_reader.db')
    expect(text).toContain('noor_settings')
    expect(text).toContain('noor_quran_audio')
    expect(text).toContain('الإحداثيات اليدوية')
    expect(text).toContain('file/datastore/')
    expect(text).toContain('api.aladhan.com')
    expect(text).toContain('everyayah.com')
    expect(text).toContain('Play Services Fused Location Provider')
    expect(text).toContain('30 يومًا')
    expect(text).toContain('SCHEDULE_EXACT_ALARM')
    expect(text).toContain('USE_EXACT_ALARM')
    expect(text).toContain('POST_NOTIFICATIONS')
    expect(text).toContain('RECEIVE_BOOT_COMPLETED')
    expect(text).toContain('FOREGROUND_SERVICE_MEDIA_PLAYBACK')
    expect(text).toContain('لا يتضمن NOOR نظام حسابات')
    expect(text).toContain('خصوصية الأطفال')
    expect(text).toContain('noor@techvisiondz.com')
    expect(text).not.toContain('com.noor.islamic')
  })

  it('never mentions the removed GitHub update system or installer permission', async () => {
    renderPage()
    const arabic = screen.getByRole('article').textContent ?? ''
    for (const stale of [
      'api.github.com',
      'noor-update.json',
      'noor_update.apk',
      'noor_update_state',
      'REQUEST_INSTALL_PACKAGES',
      'ACCESS_NETWORK_STATE',
      'التحقق من التحديثات',
    ]) {
      expect(arabic).not.toContain(stale)
    }
    expect(arabic).toContain('أُزيل نظام التحديث الداخلي')

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
    })
    const english = screen.getByRole('article').textContent ?? ''
    for (const stale of [
      'api.github.com',
      'noor-update.json',
      'REQUEST_INSTALL_PACKAGES',
      'checks for updates',
    ]) {
      expect(english).not.toContain(stale)
    }
    expect(english).toContain('no account system')
    expect(english).toContain('manual coordinates')
    expect(english).toContain('30 days')
  })

  it('renders a table of contents whose anchors match the policy sections', () => {
    renderPage()

    const tocLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.app-policy__toc a'),
    )
    expect(tocLinks.length).toBe(17)

    for (const link of tocLinks) {
      const id = (link.getAttribute('href') ?? '').replace('#', '')
      expect(document.getElementById(id)).not.toBeNull()
    }

    for (const heading of [
      'المقدمة والنطاق',
      'ما لا يطلبه التطبيق',
      'البيانات المحفوظة محليًا',
      'الموقع الجغرافي',
      'مواقيت الصلاة والخدمات الخارجية',
      'بثّ التلاوة',
      'القبلة ومستشعرات الجهاز',
      'الإشعارات والمنبهات',
      'الاتصالات بالشبكة',
      'مزوّدو الخدمات الخارجية',
      'الاحتفاظ والحذف',
      'النسخ الاحتياطي في Android',
      'خياراتك',
      'ممارسات الأمان',
      'خصوصية الأطفال',
      'تحديثات السياسة',
      'التواصل',
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeTruthy()
    }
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
})
