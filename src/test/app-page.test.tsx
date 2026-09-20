import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, cleanup, screen } from '@testing-library/react'
import { AppPage } from '../pages/AppPage'
import { appRelease } from '../lib/app-release'
import generatedAppRelease from '../lib/app-release.generated.json'

// The /app counter is fetched from Supabase on mount. Keep this suite focused
// on the landing-page contract by disabling the Supabase-backed stats fetch
// (no real network I/O in tests). With isSupabaseConfigured false the AppPage
// renders no counter — the download URL/CTA assertions below are unaffected.
vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: false,
  supabase: {},
}))

const STABLE_APK_URL =
  'https://github.com/nnou64396/tech-vision-dz-android/releases/latest/download/app-release.apk'

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPage (official /app landing page)', () => {
  it('points the download CTA at the stable GitHub latest release asset', () => {
    render(<AppPage />)
    const cta = screen.getByRole('link', { name: 'تحميل التطبيق الرسمي' })
    expect(cta.getAttribute('href')).toBe(appRelease.downloadUrl)
    expect(appRelease.downloadUrl).toBe(STABLE_APK_URL)
    expect(appRelease.downloadUrl.includes('/go/d/')).toBe(false)
  })

  it('derives every release-specific value from the generated release file', () => {
    expect(appRelease.version).toBe(generatedAppRelease.version)
    expect(appRelease.versionCode).toBe(generatedAppRelease.versionCode)
    expect(appRelease.releaseTag).toBe(generatedAppRelease.releaseTag)
    expect(appRelease.apkSizeBytes).toBe(generatedAppRelease.apkSizeBytes)
    expect(appRelease.apkSizeLabel).toBe(generatedAppRelease.apkSizeLabel)
    expect(appRelease.sha256.toUpperCase()).toBe(generatedAppRelease.sha256.toUpperCase())
    expect(appRelease.downloadUrl).toBe(generatedAppRelease.downloadUrl)
    expect(appRelease.releaseUrl).toBe(generatedAppRelease.releaseUrl)
  })

  it('keeps the stable, non-release-specific Android metadata', () => {
    expect(appRelease.packageName).toBe('com.techvisiondz.app')
    expect(appRelease.minSdk).toBe(26)
    expect(appRelease.downloadUrl).toBe(STABLE_APK_URL)
    expect(appRelease.releaseUrl).toBe(
      `https://github.com/nnou64396/tech-vision-dz-android/releases/tag/${appRelease.releaseTag}`,
    )
  })

  it('renders the generated release metadata on the page', () => {
    render(<AppPage />)
    expect(screen.getByText(generatedAppRelease.version)).toBeTruthy()
    expect(screen.getByText(String(generatedAppRelease.versionCode))).toBeTruthy()
    expect(screen.getByText(generatedAppRelease.sha256)).toBeTruthy()
    expect(
      screen.getByText(`يتم تنزيله مباشرة من إطلاق GitHub الرسمي ${appRelease.releaseTag}`),
    ).toBeTruthy()
  })

  it('injects SoftwareApplication and BreadcrumbList structured data for the generated release', () => {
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
    expect(software?.downloadUrl).toBe(STABLE_APK_URL)
  })

  it('sets the canonical path for /app', () => {
    render(<AppPage />)
    const canonical = document.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toContain('/app')
  })
})