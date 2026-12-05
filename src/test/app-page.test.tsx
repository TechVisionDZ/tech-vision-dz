import { afterEach, describe, expect, it } from 'vitest'
import { render, cleanup, screen } from '@testing-library/react'
import { AppPage } from '../pages/AppPage'
import { appRelease } from '../lib/app-release'
import generatedAppRelease from '../lib/app-release.generated.json'

const STABLE_APK_URL =
  'https://github.com/TechVisionDZ/tech-vision-dz-android/releases/latest/download/app-release.apk'
const APKPURE_URL = 'https://apkpure.com/p/com.techvisiondz.app'

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPage (official /app landing page)', () => {
  it('restores the direct official APK download as the primary action', () => {
    render(<AppPage />)
    const apk = screen.getByRole('link', {
      name: `تحميل APK الرسمي (${appRelease.version})`,
    })
    expect(apk.getAttribute('href')).toBe(appRelease.apkDownloadUrl)
    expect(apk.getAttribute('href')).toBe(
      `https://github.com/TechVisionDZ/tech-vision-dz-android/releases/download/${appRelease.releaseTag}/app-release.apk`,
    )
    expect(apk.hasAttribute('download')).toBe(true)
    expect(apk.classList.contains('button--primary')).toBe(true)
  })

  it('keeps APKPure as a secondary download option', () => {
    render(<AppPage />)
    const apkpure = screen.getByRole('link', { name: 'تنزيل من APKPure' })
    expect(apkpure.getAttribute('href')).toBe(APKPURE_URL)
    expect(apkpure.getAttribute('target')).toBe('_blank')
  })

  it('shows the APK file format and size on the page', () => {
    render(<AppPage />)
    expect(screen.getByText('صيغة الملف')).toBeTruthy()
    expect(screen.getByText('APK')).toBeTruthy()
    expect(screen.getByText('حجم ملف APK')).toBeTruthy()
    expect(document.body.textContent).toContain(
      generatedAppRelease.apkSizeLabel,
    )
  })

  it('renders the official TECH VISION DZ app icon from the local assets', () => {
    render(<AppPage />)
    const icon = screen.getByRole('img', {
      name: 'أيقونة تطبيق TECH VISION DZ',
    })
    expect(icon.getAttribute('src')).toBe(
      '/images/app-icon-tech-vision-dz.png',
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
    expect(appRelease.minSdk).toBe(26)
    expect(appRelease.downloadUrl).toBe(STABLE_APK_URL)
    expect(appRelease.releaseUrl).toBe(
      `https://github.com/TechVisionDZ/tech-vision-dz-android/releases/tag/${appRelease.releaseTag}`,
    )
  })

  it('renders the generated release metadata on the page', () => {
    render(<AppPage />)
    expect(screen.getByText(generatedAppRelease.version)).toBeTruthy()
    expect(screen.getByText(String(generatedAppRelease.versionCode))).toBeTruthy()
    expect(screen.getByText(generatedAppRelease.sha256)).toBeTruthy()
    expect(document.body.textContent).not.toContain('GitHub')
  })

  it('omits direct APK download metadata while keeping app and breadcrumb structured data', () => {
    render(<AppPage />)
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

  it('does not show a download counter, loading placeholder, or upcoming stores', () => {
    render(<AppPage />)
    expect(document.querySelector('.app-hero__download-count')).toBeNull()
    expect(screen.queryByText('…')).toBeNull()
    expect(screen.queryByRole('heading', { name: /المتاجر الرسمية/ })).toBeNull()
    expect(screen.queryByText('Google Play')).toBeNull()
  })

  it('sets the canonical path for /app', () => {
    render(<AppPage />)
    const canonical = document.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toContain('/app')
  })
})