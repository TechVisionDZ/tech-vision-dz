import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppPage } from '../pages/AppPage'

vi.mock('../lib/supabase/queries/appDownloadStats', () => ({
  TECH_VISION_APP_KEY: 'tech-vision-dz-android',
  getAppDownloadSeed: () => 80,
  getAppDownloadTotal: vi.fn(async () => 80),
  recordAppDownload: vi.fn(async () => 81),
}))

vi.mock('../lib/country', () => ({ getVisitorCountryCode: vi.fn(async () => null) }))

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPage download counter', () => {
  it('shows the TECH VISION download counter', async () => {
    render(
      <MemoryRouter>
        <AppPage />
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByText('80')).toBeTruthy()
    })
    expect(document.querySelector('.app-hero__download-count')).not.toBeNull()
  })
})
