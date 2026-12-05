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
  'https://github.com/TechVisionDZ/Noor/releases/latest/download/app-release.apk'
const RELEASE_URL = 'https://github.com/TechVisionDZ/Noor/releases/tag/v1.4.0'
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
  it('offers a direct APK download as primary and APKPure as secondary', () => {
    renderPage()

    const download = screen.getByRole('link', {
      name: `تحميل تطبيق NOOR ${noorRelease.version} مباشرة`,
    })
    expect(download.getAttribute('href')).toBe(STABLE_APK_URL)
    expect(download.getAttribute('download')).toBe(
      `noor-${noorRelease.version}.apk`,
    )
    expect(download.textContent).toBe(`تحميل NOOR ${noorRelease.version}`)
    expect(renderedHrefs().filter((href) => href === STABLE_APK_URL)).toHaveLength(
      1,
    )

    const apkpure = screen.getByRole('link', {
      name: 'التحميل عبر APKPure',
    })
    expect(apkpure.getAttribute('href')).toBe(APKPURE_URL)
    expect(apkpure.getAttribute('target')).toBe('_blank')
    expect(apkpure.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('renders the official NOOR app icon from the local assets', () => {
    renderPage()
    const icon = screen.getByRole('img', { name: 'أيقونة تطبيق NOOR' })
    expect(icon.getAttribute('src')).toBe('/images/noor-app-icon-512.png')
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
    expect(noorRelease.minSdk).toBe(36)
    expect(noorRelease.minAndroid).toBe('Android 16')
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
    expect(
      screen.getByText(generatedNoorRelease.publishedAt.slice(0, 10)),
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

  it('links only to the verified release asset, APKPure, and release notes', () => {
    renderPage()

    const hrefs = renderedHrefs()
    const githubLinks = hrefs.filter((href) =>
      (href ?? '').startsWith('https://github.com/'),
    )

    expect(githubLinks).toContain(STABLE_APK_URL)
    expect(githubLinks).toContain(RELEASE_URL)
    expect(githubLinks).toHaveLength(2)
    expect(hrefs).toContain(APKPURE_URL)
    expect(hrefs.some((href) => /\/tree\/|\/blob\//.test(href ?? ''))).toBe(
      false,
    )
    expect(document.body.textContent).not.toContain('مستودع')
    expect(document.body.textContent).not.toContain('الشيفرة المصدرية')
    expect(document.body.textContent).not.toContain(STABLE_APK_URL)
  })

  it('renders the 1.4.0 release notes highlights and a release link', () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: `ما الجديد في ${noorRelease.version}`,
      }),
    ).toBeTruthy()
    expect(
      screen.getByText(/إعادة تصميم كاملة للواجهة وفق مبادئ Fluent Design 2/),
    ).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'ملاحظات الإصدار الكاملة' }).getAttribute(
        'href',
      ),
    ).toBe(RELEASE_URL)
  })

  it('states the direct download size and does not render the raw GitHub URL in text', () => {
    renderPage()

    expect(
      screen.getAllByText(new RegExp(generatedNoorRelease.apkSizeLabel)).length,
    ).toBeGreaterThan(0)
    expect(screen.queryByText(STABLE_APK_URL)).toBeNull()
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
    ).toContain('/images/noor-app-icon-512.png')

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
    expect(text).toContain(
      'يتلقى NOOR التحديثات من إصدارات GitHub الرسمية داخل التطبيق',
    )
    expect(text).toContain('app-release.apk')
  })
})
