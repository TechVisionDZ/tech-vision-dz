import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { NoorPage } from '../pages/NoorPage'
import { noorRelease } from '../lib/noor-release'
import generatedNoorRelease from '../lib/noor-release.generated.json'

const writeText = vi.fn()

const STABLE_APK_URL =
  'https://github.com/nnou64396/Noor/releases/latest/download/app-release.apk'
const APKPURE_URL = 'https://apkpure.com/p/dz.techvision.noor'

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/Noor']}>
      <NoorPage />
    </MemoryRouter>,
  )
}

function renderedHrefs() {
  return Array.from(document.querySelectorAll('a'), (link) =>
    link.getAttribute('href'),
  )
}

beforeEach(() => {
  writeText.mockReset()
  writeText.mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
})

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('NoorPage (official /Noor landing page)', () => {
  it('keeps APKPure as the only APK download button', () => {
    renderPage()
    expect(
      screen.getByRole('link', { name: 'تنزيل من APKPure' }).getAttribute('href'),
    ).toBe(APKPURE_URL)
    expect(screen.queryByRole('link', { name: 'تحميل تطبيق NOOR' })).toBeNull()
    expect(
      Array.from(document.querySelectorAll('a')).some((link) =>
        link.getAttribute('href')?.endsWith('.apk'),
      ),
    ).toBe(false)
  })

  it('renders the official NOOR app icon from the local assets', () => {
    renderPage()
    const icon = screen.getByRole('img', { name: 'أيقونة تطبيق NOOR' })
    expect(icon.getAttribute('src')).toBe('/images/app-icon-noor.png')
    expect(icon.getAttribute('width')).toBe('512')
    expect(icon.getAttribute('height')).toBe('512')
    expect(icon.classList.contains('app-hero__icon')).toBe(true)
  })

  it('derives every release-specific value from the generated NOOR metadata', () => {
    expect(noorRelease.version).toBe(generatedNoorRelease.version)
    expect(noorRelease.versionCode).toBe(generatedNoorRelease.versionCode)
    expect(noorRelease.releaseTag).toBe(generatedNoorRelease.releaseTag)
    expect(noorRelease.releaseName).toBe(generatedNoorRelease.releaseName)
    expect(noorRelease.apkSizeBytes).toBe(generatedNoorRelease.apkSizeBytes)
    expect(noorRelease.apkSizeLabel).toBe(generatedNoorRelease.apkSizeLabel)
    expect(noorRelease.sha256.toUpperCase()).toBe(
      generatedNoorRelease.sha256.toUpperCase(),
    )
    expect(noorRelease.downloadUrl).toBe(STABLE_APK_URL)
    expect(noorRelease.releaseAssetUrl).toBe(generatedNoorRelease.downloadUrl)
    expect(noorRelease.releaseUrl).toBe(generatedNoorRelease.releaseUrl)
  })

  it('keeps the verified, release-independent Android identity', () => {
    expect(noorRelease.packageName).toBe('dz.techvision.noor')
    expect(noorRelease.minSdk).toBe(26)
    expect(noorRelease.minAndroid).toBe('Android 8.0')
    expect(noorRelease.signingCertificateSha256).toBe(
      '6c4e68e4f8a1bc982a09611886f0eda25893642e24f14fa77642ea1a6b3ef83d',
    )
  })

  it('renders the release facts using the /app specification layout', () => {
    const { container } = renderPage()

    expect(container.querySelector('.app-spec')).not.toBeNull()
    expect(container.querySelector('.app-sha')).not.toBeNull()

    for (const label of [
      'الإصدار',
      'رقم النسخة (Version Code)',
      'الحد الأدنى لنظام أندرويد',
      'اسم الحزمة',
      'حجم ملف APK',
    ]) {
      expect(screen.getByText(label)).toBeTruthy()
    }

    expect(screen.getByText(generatedNoorRelease.version)).toBeTruthy()
    expect(
      screen.getByText(String(generatedNoorRelease.versionCode)),
    ).toBeTruthy()
    expect(screen.getByText('dz.techvision.noor')).toBeTruthy()
    expect(
      screen.getByText(
        `${generatedNoorRelease.apkSizeBytes.toLocaleString('en-US')} بايت (${generatedNoorRelease.apkSizeLabel})`,
      ),
    ).toBeTruthy()
  })

  it('shows exactly one APK SHA-256 fingerprint, labelled as the APK file fingerprint', () => {
    renderPage()

    const heading = screen.getByRole('heading', {
      name: 'بصمة ملف APK (SHA-256)',
    })
    const shaBlock = heading.closest('.app-sha')
    expect(shaBlock).not.toBeNull()

    expect(
      within(shaBlock as HTMLElement).getByText(generatedNoorRelease.sha256),
    ).toBeTruthy()
    expect(screen.getAllByText(generatedNoorRelease.sha256)).toHaveLength(1)
    expect(
      within(shaBlock as HTMLElement).getByText(
        /هذه بصمة ملف APK وليست بصمة شهادة التوقيع/,
      ),
    ).toBeTruthy()

    // The signing-certificate fingerprint is verification metadata, not the
    // APK file fingerprint, and must not be shown as if it were the same value.
    expect(document.body.textContent).not.toContain(
      noorRelease.signingCertificateSha256,
    )
  })

  it('copies the APK fingerprint to the clipboard and announces the result', async () => {
    renderPage()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'نسخ بصمة ملف APK (SHA-256)',
      }),
    )

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(generatedNoorRelease.sha256)
    })
    expect(screen.getByText('تم نسخ البصمة إلى الحافظة.')).toBeTruthy()
  })

  it('falls back to manual selection when the clipboard is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    })
    renderPage()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'نسخ بصمة ملف APK (SHA-256)',
      }),
    )

    await waitFor(() => {
      expect(
        screen.getByText('تعذّر النسخ تلقائيًا؛ حدّد البصمة يدويًا.'),
      ).toBeTruthy()
    })
    expect(writeText).not.toHaveBeenCalled()
  })

  it('exposes no GitHub account, repository, profile or source-code links', () => {
    renderPage()

    const hrefs = renderedHrefs()
    expect(hrefs).toContain(APKPURE_URL)
    expect(hrefs).not.toContain('https://github.com/nnou64396/Noor')
    expect(hrefs.some((href) => /github\.com\/[^/]+\/Noor$/.test(href ?? ''))).toBe(
      false,
    )
    expect(hrefs.some((href) => (href ?? '').includes('/releases/tag/'))).toBe(
      false,
    )
    expect(
      hrefs.some((href) => /\/releases\/?$/.test(href ?? '')),
    ).toBe(false)

    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(/github/i)
    expect(text).not.toContain('nnou64396')
    expect(text).not.toContain('مستودع')
    expect(text).not.toContain('الشيفرة المصدرية')
    expect(text).not.toContain('جميع الإصدارات')
  })

  it('does not render the release notes section', () => {
    renderPage()
    expect(screen.queryByText('ملاحظات الإصدار')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'ملاحظات الإصدار' })).toBeNull()
  })

  it('does not expose a direct APK download link', () => {
    renderPage()

    const hrefs = renderedHrefs()
    const downloadLinks = hrefs.filter((href) => href?.endsWith('.apk'))
    expect(downloadLinks).toEqual([])
  })

  it('sets /Noor canonical, social metadata and SoftwareApplication JSON-LD', () => {
    renderPage()

    expect(document.title).toBe(
      'NOOR — تطبيق القرآن والأذكار | TECH VISION DZ',
    )
    const canonical = document.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toMatch(/\/Noor$/)
    expect(
      document
        .querySelector('meta[property="og:image"]')
        ?.getAttribute('content'),
    ).toContain('/images/noor-icon-512.png')

    const scripts = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    )
    const software = scripts
      .map((s) => JSON.parse(s.textContent ?? '{}') as Record<string, unknown>)
      .find((parsed) => parsed['@type'] === 'SoftwareApplication')
    expect(software?.softwareVersion).toBe(generatedNoorRelease.version)
    expect(software).not.toHaveProperty('downloadUrl')
    expect(software?.applicationCategory).toBe('LifestyleApplication')
  })

  it('links to the bilingual NOOR privacy policy', () => {
    renderPage()
    const privacyLink = screen.getByRole('link', {
      name: 'سياسة خصوصية NOOR',
    })
    expect(privacyLink.getAttribute('href')).toBe('/Noor/Privacy')
  })

  it('states the verified install and update safety behaviour', () => {
    renderPage()
    const text = document.body.textContent ?? ''
    expect(text).toContain('يتلقى تطبيق NOOR التحديثات حصريًا عبر متاجر التطبيقات الرسمية')
    expect(text).toContain('app-release.apk')
  })
})
