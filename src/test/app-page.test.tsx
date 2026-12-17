import { afterEach, describe, expect, it } from 'vitest'
import { render, cleanup, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppPage } from '../pages/AppPage'
import { appRelease } from '../lib/app-release'
import generatedAppRelease from '../lib/app-release.generated.json'

const STABLE_APK_URL =
  'https://github.com/TechVisionDZ/tech-vision-dz-android/releases/latest/download/app-release.apk'

function renderPage() {
  return render(
    <MemoryRouter>
      <AppPage />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPage (official /app landing page)', () => {
  it('shows the public download action and a protected release link', () => {
    renderPage()
    expect(screen.getByRole('button', { name: /APK/i })).toBeTruthy()
    const releases = screen.getAllByRole('link', { name: /GitHub/i })
    expect(releases.some((a) => a.getAttribute('href') === '/go/release/tech-vision-dz-android')).toBe(true)
  })

  it('uses the protected release route for official release links', () => {
    renderPage()
    const releaseLinks = screen.getAllByRole('link', {
      name: 'عرض الإصدار على GitHub',
    })
    expect(releaseLinks.length).toBeGreaterThan(0)
    expect(releaseLinks.every((link) =>
      link.getAttribute('href') === '/go/release/tech-vision-dz-android',
    )).toBe(true)
    expect(screen.getByRole('link', { name: 'صفحة الإصدارات الرسمية' }))
      .toHaveAttribute('href', '/go/release/tech-vision-dz-android')
  })

  it('describes the read-only reader without removed account features', () => {
    renderPage()
    const text = document.body.textContent ?? ''
    expect(text).toContain('للقراءة فقط')
    expect(text).toContain('أربع لغات')
    expect(text).toContain('السمة الفاتحة والداكنة')
    expect(text).not.toMatch(/Google Sign-In|Passkey|تسجيل الدخول بـ Google/i)
    expect(text).not.toContain('حفظ المقالات')
    expect(text).not.toContain('المفضّلة')
    expect(text).not.toContain('استخدم حسابك')
  })

  it('shows the APK file format and size on the page', () => {
    renderPage()
    expect(screen.getByText('صيغة الملف')).toBeTruthy()
    expect(screen.getByText('APK')).toBeTruthy()
    expect(screen.getByText('حجم ملف APK')).toBeTruthy()
    expect(document.body.textContent).toContain(
      generatedAppRelease.apkSizeLabel,
    )
  })

  it('renders the official TECH VISION DZ app icon from the local assets', () => {
    renderPage()
    const icon = screen.getByRole('img', {
      name: 'أيقونة تطبيق TECH VISION DZ',
    })
    expect(icon.getAttribute('src')).toBe(
      '/images/app-icon-tech-vision-dz.jpeg',
    )
    expect(icon.getAttribute('width')).toBe('512')
    expect(icon.getAttribute('height')).toBe('512')
    expect(icon.classList.contains('app-hero__icon')).toBe(true)
  })

  it('derives every release-specific value from the generated release file', () => {
    expect(appRelease.version).toBe(generatedAppRelease.version)
    expect(appRelease.versionCode).toBe(generatedAppRelease.versionCode)
    expect(appRelease.releaseTag).toBe(generatedAppRelease.releaseTag)
    expect(appRelease.apkSizeBytes).toBe(generatedAppRelease.apkSizeBytes)
    expect(appRelease.apkSizeLabel).toBe(generatedAppRelease.apkSizeLabel)
    expect(appRelease.sha256.toUpperCase()).toBe(generatedAppRelease.sha256.toUpperCase())
    expect(appRelease.downloadUrl).toBe(generatedAppRelease.downloadUrl)
    expect(appRelease.apkDownloadUrl).toBe(
      `https://github.com/TechVisionDZ/tech-vision-dz-android/releases/download/${generatedAppRelease.releaseTag}/app-release.apk`,
    )
    expect(appRelease.releaseUrl).toBe(generatedAppRelease.releaseUrl)
  })

  it('keeps the stable, non-release-specific Android metadata', () => {
    expect(appRelease.packageName).toBe('com.techvisiondz.app')
    expect(appRelease.minSdk).toBe(36)
    expect(appRelease.minAndroid).toBe('Android 16')
    expect(appRelease.downloadUrl).toBe(STABLE_APK_URL)
    expect(appRelease.releaseUrl).toBe(
      `https://github.com/TechVisionDZ/tech-vision-dz-android/releases/tag/${appRelease.releaseTag}`,
    )
  })

  it('renders the generated release metadata on the page', () => {
    renderPage()
    expect(screen.getAllByText(generatedAppRelease.version).length).toBeGreaterThan(0)
    expect(
      screen.getAllByText(String(generatedAppRelease.versionCode)).length,
    ).toBeGreaterThan(0)
    expect(screen.getByText(generatedAppRelease.sha256)).toBeTruthy()
  })

  it('offers APKPure as a clearly labelled alternative download', () => {
    renderPage()
    const github = screen.getByRole('button', {
      name: `التحميل الرسمي — GitHub (${appRelease.version})`,
    })
    expect(github).toBeTruthy()

    const apkpure = screen.getByRole('link', {
      name: 'التحميل البديل — APKPure',
    })
    expect(apkpure.getAttribute('href')).toBe(
      'https://apkpure.com/p/com.techvisiondz.app',
    )
    expect(apkpure.getAttribute('target')).toBe('_blank')
    expect(apkpure.getAttribute('rel')).toBe('noopener noreferrer')
    expect(document.body.textContent).toContain(
      'قد يعرض APKPure إصدارًا أقدم من التطبيق',
    )
    expect(document.body.textContent).toContain(
      `المصدر المضمون للإصدار ${appRelease.version}`,
    )
  })

  it('omits direct APK download metadata while keeping app and breadcrumb structured data', () => {
    renderPage()
    const scripts = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    )
    const types = scripts.map((s) => {
      const parsed = JSON.parse(s.textContent ?? '{}') as { '@type'?: string }
      return parsed['@type']
    })
    expect(types).toContain('SoftwareApplication')
    expect(types).toContain('BreadcrumbList')

    const software = scripts
      .map((s) => JSON.parse(s.textContent ?? '{}') as Record<string, unknown>)
      .find((parsed) => parsed['@type'] === 'SoftwareApplication')
    expect(software?.softwareVersion).toBe(generatedAppRelease.version)
    expect(software).not.toHaveProperty('downloadUrl')
  })

  it('links the GitHub repository and the app privacy policy', () => {
    renderPage()
    const repo = screen.getByRole('link', {
      name: 'مستودع التطبيق على GitHub',
    })
    expect(repo.getAttribute('href')).toBe(
      'https://github.com/TechVisionDZ/tech-vision-dz-android',
    )
    const privacyLinks = screen.getAllByRole('link', {
      name: 'سياسة خصوصية التطبيق',
    })
    expect(privacyLinks.length).toBeGreaterThan(0)
    for (const privacy of privacyLinks) {
      expect(privacy.getAttribute('href')).toBe('/app/privacy')
    }
  })

  it('shows the download counter without upcoming stores', () => {
    renderPage()
    expect(document.querySelector('.app-hero__download-count')).not.toBeNull()
    expect(screen.queryByText('…')).toBeNull()
    expect(screen.queryByRole('heading', { name: /المتاجر الرسمية/ })).toBeNull()
    expect(screen.queryByText('Google Play')).toBeNull()
  })

  it('renders the French and Russian landing pages', () => {
    const french = render(
      <MemoryRouter initialEntries={['/app?lang=fr']}>
        <AppPage />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'TECH VISION DZ pour Android' }),
    ).toBeInTheDocument()
    french.unmount()

    render(
      <MemoryRouter initialEntries={['/app?lang=ru']}>
        <AppPage />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'TECH VISION DZ для Android' }),
    ).toBeInTheDocument()
  })

  it('sets the canonical path for /app', () => {
    renderPage()
    const canonical = document.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toContain('/app')
  })
})