import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Footer } from '../components/Footer'
import { FOOTER_APPS } from '../lib/footer-apps'
import { appRelease } from '../lib/app-release'
import { noorRelease } from '../lib/noor-release'
import { noteyRelease } from '../lib/notey-release'

function renderFooter() {
  return render(
    <MemoryRouter initialEntries={['/news']}>
      <Footer />
    </MemoryRouter>,
  )
}

describe('Footer OUR APPS section', () => {
  it('lists the three official apps with their public APK URLs', () => {
    renderFooter()

    expect(FOOTER_APPS.map((app) => app.id)).toEqual([
      'noor',
      'tech-vision-dz',
      'notey',
    ])

    const noor = screen.getByRole('link', {
      name: 'تحميل تطبيق NOOR (APK)',
    })
    expect(noor).toHaveAttribute('href', noorRelease.downloadUrl)

    const tvdz = screen.getByRole('link', {
      name: 'تحميل تطبيق TECH VISION DZ (APK)',
    })
    expect(tvdz).toHaveAttribute('href', appRelease.apkDownloadUrl)

    const notey = screen.getByRole('link', {
      name: 'تحميل تطبيق Notey (APK)',
    })
    expect(notey).toHaveAttribute('href', noteyRelease.downloadUrl)
  })

  it('downloads directly instead of routing through an auth-gated redirect', () => {
    renderFooter()

    for (const link of screen.getAllByRole('link', { name: /\(APK\)$/ })) {
      expect(link).toHaveAttribute('download')
      expect(link).not.toHaveAttribute('target')
      expect(link.getAttribute('href')).not.toMatch(/\/go\/release\//)
      expect(link.getAttribute('href')).toMatch(/^https:\/\/github\.com\//)
    }
  })

  it('reuses the official in-site app icons', () => {
    renderFooter()

    for (const app of FOOTER_APPS) {
      const link = screen.getByRole('link', {
        name: `تحميل تطبيق ${app.name} (APK)`,
      })
      const img = link.querySelector('img')
      expect(img).toHaveAttribute('src', app.icon)
      expect(img?.getAttribute('src')).toMatch(/^\/images\//)
    }
  })

  it('renders the OUR APPS label below the Follow Us block', () => {
    renderFooter()
    expect(screen.getByText(/OUR APPS/)).toBeInTheDocument()
  })
})
