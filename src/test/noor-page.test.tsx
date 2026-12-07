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

const RELEASE_ASSET_URL =
  'https://github.com/TechVisionDZ/Noor/releases/download/v1.5.0/app-release.apk'
const RELEASE_URL = 'https://github.com/TechVisionDZ/Noor/releases/tag/v1.5.0'
const REPO_URL = 'https://github.com/TechVisionDZ/Noor'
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
  it('offers the exact v1.5.0 release asset as the primary APK download', () => {
    renderPage()

    const download = screen.getByRole('link', {
      name: `تحميل تطبيق NOOR ${noorRelease.version} مباشرة`,
    })
    expect(download.getAttribute('href')).toBe(RELEASE_ASSET_URL)
    expect(download.getAttribute('download')).toBe(
      `noor-${noorRelease.version}.apk`,
    )
    expect(download.textContent).toBe(
      `تحميل NOOR ${noorRelease.version} (APK)`,
    )
    expect(renderedHrefs().filter((href) => href === RELEASE_ASSET_URL)).toHaveLength(
      2,
    )
    expect(renderedHrefs().some((href) => /\/releases\/latest\//.test(href ?? ''))).toBe(
      false,
    )
  })

  it('keeps the verified APKPure listing as the alternative download', () => {
    renderPage()

    const apkpure = screen.getByRole('link', {
      name: 'التحميل عبر APKPure',
    })
    expect(apkpure.getAttribute('href')).toBe(APKPURE_URL)
    expect(apkpure.getAttribute('target')).toBe('_blank')
    expect(apkpure.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('renders the official NOOR app icon only, with no invented screenshots', () => {
    renderPage()
    const images = Array.from(document.querySelectorAll('img'))
    expect(images).toHaveLength(1)

    const icon = screen.getByRole('img', { name: 'أيقونة تطبيق NOOR' })
    expect(icon.getAttribute('src')).toBe('/images/noor-app-icon-512.png')
    expect(icon.getAttribute('width')).toBe('512')
    expect(icon.getAttribute('height')).toBe('512')
    expect(icon.classList.contains('app-hero__icon')).toBe(true)
  })

  it('derives every release-specific value from the generated NOOR metadata', () => {
    expect(noorRelease.version).toBe('1.5.0')
    expect(noorRelease.versionCode).toBe(16)
    expect(noorRelease.releaseTag).toBe('v1.5.0')
    expect(noorRelease.releaseName).toBe('NOOR 1.5.0')
    expect(noorRelease.apkSizeBytes).toBe(11237281)
    expect(noorRelease.apkAssetName).toBe('app-release.apk')
    expect(noorRelease.sha256).toBe(
      'FD4649E2D8DD9D9463E6D8A350EC3D27BCE0EF5314A8AB58893BA6C4BFB050C3',
    )
    expect(noorRelease.releaseAssetUrl).toBe(RELEASE_ASSET_URL)
    expect(noorRelease.releaseUrl).toBe(RELEASE_URL)

    expect(noorRelease.version).toBe(generatedNoorRelease.version)
    expect(noorRelease.versionCode).toBe(generatedNoorRelease.versionCode)
    expect(noorRelease.apkSizeBytes).toBe(generatedNoorRelease.apkSizeBytes)
    expect(noorRelease.apkSizeLabel).toBe(generatedNoorRelease.apkSizeLabel)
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
      'اسم ملف APK',
      'حجم ملف APK',
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }

    expect(
      screen.getAllByText(generatedNoorRelease.version).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByText(String(generatedNoorRelease.versionCode)).length,
    ).toBeGreaterThan(0)
    expect(screen.getByText('dz.techvision.noor')).toBeTruthy()
    expect(
      screen.getByText(
        `${generatedNoorRelease.apkSizeBytes.toLocaleString('en-US')} بايت (${generatedNoorRelease.apkSizeLabel})`,
      ),
    ).toBeTruthy()
    expect(screen.getByText('Android 16 (API 36)')).toBeTruthy()
    expect(
      screen.getByText(generatedNoorRelease.publishedAt.slice(0, 10)),
    ).toBeTruthy()
  })

  it('shows the APK file SHA-256 separately from the signing certificate fingerprint', () => {
    renderPage()

    const fileHeading = screen.getByRole('heading', {
      name: 'بصمة ملف APK (SHA-256)',
    })
    const fileBlock = fileHeading.closest('.app-sha')
    expect(fileBlock).not.toBeNull()
    expect(
      within(fileBlock as HTMLElement).getByText(generatedNoorRelease.sha256),
    ).toBeTruthy()
    expect(
      within(fileBlock as HTMLElement).getByText(
        /هذه بصمة ملف APK وليست بصمة شهادة التوقيع/,
      ),
    ).toBeTruthy()

    const certHeading = screen.getByRole('heading', {
      name: 'شهادة التوقيع الإنتاجية (بصمة الشهادة)',
    })
    const certBlock = certHeading.closest('.app-sha')
    expect(certBlock).not.toBeNull()
    expect(
      within(certBlock as HTMLElement).getByText(
        noorRelease.signingCertificateSha256,
      ),
    ).toBeTruthy()
    expect(screen.getAllByText(generatedNoorRelease.sha256)).toHaveLength(1)
    expect(
      screen.getAllByText(noorRelease.signingCertificateSha256),
    ).toHaveLength(1)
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
    expect(screen.getByText('تم النسخ إلى الحافظة.')).toBeTruthy()
  })

  it('copies the signing certificate fingerprint separately', async () => {
    renderPage()

    fireEvent.click(
      screen.getByRole('button', { name: 'نسخ بصمة شهادة التوقيع' }),
    )

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        noorRelease.signingCertificateSha256,
      )
    })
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
        screen.getByText('تعذّر النسخ تلقائيًا؛ حدّد القيمة يدويًا.'),
      ).toBeTruthy()
    })
    expect(writeText).not.toHaveBeenCalled()
  })

  it('links only to the official release asset, release page, repository and APKPure', () => {
    renderPage()

    const hrefs = renderedHrefs()
    const githubLinks = hrefs.filter((href) =>
      (href ?? '').startsWith('https://github.com/'),
    )

    expect(githubLinks.filter((href) => href === RELEASE_ASSET_URL)).toHaveLength(
      2,
    )
    expect(githubLinks).toContain(RELEASE_URL)
    expect(githubLinks).toContain(REPO_URL)
    for (const href of githubLinks) {
      expect([RELEASE_ASSET_URL, RELEASE_URL, REPO_URL]).toContain(href)
    }
    expect(hrefs).toContain(APKPURE_URL)
    expect(hrefs.some((href) => /\/tree\/|\/blob\//.test(href ?? ''))).toBe(false)
    expect(document.body.textContent).not.toContain(RELEASE_ASSET_URL)
  })

  it('renders the 1.5.0 release notes highlights and a release link', () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: `ما الجديد في ${noorRelease.version}`,
      }),
    ).toBeTruthy()
    expect(
      screen.getByText(/إعادة تصميم كاملة للواجهة بنظام تصميم جديد/),
    ).toBeTruthy()
    expect(
      screen
        .getByRole('link', { name: 'ملاحظات الإصدار الكاملة' })
        .getAttribute('href'),
    ).toBe(RELEASE_URL)
  })

  it('states the v1.5.0 emerald glass identity and the app screens', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'هوية NOOR الجديدة' }),
    ).toBeTruthy()
    expect(document.body.textContent).toContain('أسطح زجاجية شفافة')
    expect(
      screen.getByRole('heading', { name: 'شاشات التطبيق' }),
    ).toBeTruthy()
    expect(document.querySelectorAll('.noor-screen-list__item').length).toBeGreaterThan(
      5,
    )
  })

  it('states the removed update system instead of an in-app updater', () => {
    renderPage()
    const text = document.body.textContent ?? ''

    expect(text).toContain('أُزيل نظام التحديث الداخلي')
    expect(text).toContain('لا يثبّت أي تحديث')
    expect(text).toContain('app-release.apk')
    expect(text).not.toContain('يتلقى NOOR التحديثات من إصدارات GitHub الرسمية')
    expect(text).not.toContain('نظام التحديث في SharedPreferences')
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
    expect(software?.softwareVersion).toBe('1.5.0')
    expect(software).not.toHaveProperty('downloadUrl')
    expect(software?.applicationCategory).toBe('LifestyleApplication')
  })

  it('links to the bilingual NOOR privacy policy', () => {
    renderPage()
    const privacyLinks = screen.getAllByRole('link', {
      name: 'سياسة خصوصية NOOR',
    })
    expect(privacyLinks.length).toBeGreaterThan(0)
    for (const link of privacyLinks) {
      expect(link.getAttribute('href')).toBe('/Noor/Privacy')
    }
  })
})
