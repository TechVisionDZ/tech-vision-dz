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
  it('points the download CTA at the stable GitHub latest release asset', () => {
    render(<AppPage />)
    const cta = screen.getByRole('link', { name: 'تحميل التطبيق الرسمي' })
    expect(cta.getAttribute('href')).toBe(appRelease.downloadUrl)
    expect(appRelease.downloadUrl).toBe(
      'https://github.com/nnou64396/tech-vision-dz-android/releases/latest/download/app-release.apk',
    )
    expect(appRelease.downloadUrl.includes('/go/d/')).toBe(false)
  })

  it('carries the exact public release metadata', () => {
    expect(appRelease.version).toBe('1.0.0')
    expect(appRelease.versionCode).toBe(2)
    expect(appRelease.packageName).toBe('com.techvisiondz.app')
    expect(appRelease.minSdk).toBe(26)
    expect(appRelease.apkSizeBytes).toBe(3215139)
    expect(appRelease.sha256.toUpperCase()).toBe(
      'EE1C4A6120FEB2C230CD19E9CD98327F9E9793BBD07C1887F0C86565B849A4AC',
    )
    expect(appRelease.releaseUrl).toBe(
      'https://github.com/nnou64396/tech-vision-dz-android/releases/tag/v1.0.1',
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