import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Outlet } from 'react-router-dom'
import App from '../App'
import { TechyPlayerPrivacyPage } from '../pages/TechyPlayerPrivacyPage'
import { techyPlayerRelease } from '../lib/techy-player-release'
import { TECHY_PLAYER_HOME_PATH, TECHY_PLAYER_PRIVACY_PATH, TECHY_PLAYER_TERMS_PATH } from '../lib/techy-player-routes'

vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  SUPABASE_CONFIG_ERROR: '',
  supabase: {},
}))

vi.mock('../lib/AuthProvider', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

vi.mock('../lib/SavedArticlesProvider', () => ({
  SavedArticlesProvider: ({ children }: { children: ReactNode }) => (
    <>{children}</>
  ),
}))

vi.mock('../layouts/PublicLayout', () => ({
  PublicLayout: () => (
    <div data-testid="public-layout">
      <Outlet />
    </div>
  ),
}))

function renderAt(path: string) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

beforeEach(() => {
  window.history.pushState({}, '', '/')
})

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  window.history.pushState({}, '', '/')
})

describe('Techy Player release metadata', () => {
  it('uses the verified release identity', () => {
    expect(TECHY_PLAYER_HOME_PATH).toBe('/TechyPlayer')
    expect(TECHY_PLAYER_PRIVACY_PATH).toBe('/TechyPlayer/Privacy')
    expect(TECHY_PLAYER_TERMS_PATH).toBe('/TechyPlayer/Terms')
    expect(techyPlayerRelease.version).toBe('1.0.0')
    expect(techyPlayerRelease.versionCode).toBe(1)
    expect(techyPlayerRelease.packageName).toBe('com.techvisiondz.techyplayer')
    expect(techyPlayerRelease.minSdk).toBe(36)
  })
})

describe('App exact Techy Player routing', () => {
  it('serves the Techy Player landing page at /TechyPlayer', async () => {
    renderAt('/TechyPlayer')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Techy Player',
      }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('public-layout')).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/TechyPlayer$/)
  })

  it('serves the Techy Player privacy policy at /TechyPlayer/Privacy', async () => {
    renderAt('/TechyPlayer/Privacy')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'سياسة خصوصية تطبيق Techy Player',
      }),
    ).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/TechyPlayer\/Privacy$/)
    expect(
      screen.getByRole('link', { name: 'privacy@techvisiondz.com' }),
    ).toHaveAttribute('href', 'mailto:privacy@techvisiondz.com')
  })

  it('serves the Techy Player terms of use at /TechyPlayer/Terms', async () => {
    renderAt('/TechyPlayer/Terms')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'شروط استخدام Techy Player',
      }),
    ).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/TechyPlayer\/Terms$/)
  })
})

describe('Techy Player privacy policy language switching', () => {
  it('switches the policy to English', async () => {
    render(
      <MemoryRouter initialEntries={['/TechyPlayer/Privacy']}>
        <TechyPlayerPrivacyPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Techy Player Privacy Policy',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: '1. Introduction & Our Privacy Commitment' }),
    ).toBeInTheDocument()
  })
})
