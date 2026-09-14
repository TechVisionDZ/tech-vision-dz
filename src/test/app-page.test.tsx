import { afterEach, describe, expect, it } from 'vitest'
import { render, cleanup, screen } from '@testing-library/react'
import { AppPage } from '../pages/AppPage'
import { appRelease } from '../lib/app-release'

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPage (official /app landing page)', () => {
  it('points the download CTA at the exact versioned GitHub release asset', () => {
    render(<AppPage />)
    const cta = screen.getByRole('link', { name: 'تحميل التطبيق الرسمي' })
    expect(cta.getAttribute('href')).toBe(appRelease.downloadUrl)
    expect(appRelease.downloadUrl).toBe(
      'https://github.com/nnou64396/tech-vision-dz-android/releases/download/v1.0.0/app-release.apk',
    )
    expect(appRelease.downloadUrl.includes('/go/d/')).toBe(false)
  })

  it('carries the exact public release metadata', () => {
    expect(appRelease.version).toBe('1.0')
    expect(appRelease.versionCode).toBe(1)
    expect(appRelease.packageName).toBe('com.techvisiondz.app')
    expect(appRelease.minSdk).toBe(26)
    expect(appRelease.apkSizeBytes).toBe(3158239)
    expect(appRelease.sha256.toUpperCase()).toBe(
      '08B032D9CFD2EEF985ADA6E40724727A9ADAB400E2B1DDFEDF7E6783EF741070',
    )
    expect(appRelease.releaseUrl).toBe(
      'https://github.com/nnou64396/tech-vision-dz-android/releases/tag/v1.0.0',
    )
  })

  it('injects SoftwareApplication and BreadcrumbList structured data', () => {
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
  })

  it('sets the canonical path for /app', () => {
    render(<AppPage />)
    const canonical = document.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toContain('/app')
  })
})