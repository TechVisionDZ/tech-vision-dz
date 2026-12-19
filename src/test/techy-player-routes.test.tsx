import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Outlet } from 'react-router-dom'
import App from '../App'
import { TechyPlayerPage } from '../pages/TechyPlayerPage'
import { TechyPlayerPrivacyPage } from '../pages/TechyPlayerPrivacyPage'
import { TechyPlayerTermsPage } from '../pages/TechyPlayerTermsPage'
import {
  TECHY_PLAYER_HOME_PATH,
  TECHY_PLAYER_PRIVACY_PATH,
  TECHY_PLAYER_TERMS_PATH,
} from '../lib/techy-player-routes'
import { isKnownAppPath } from '../worker'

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

describe('Techy Player canonical routes & worker allowlist', () => {
  it('defines exact canonical paths', () => {
    expect(TECHY_PLAYER_HOME_PATH).toBe('/TechyPlayer')
    expect(TECHY_PLAYER_PRIVACY_PATH).toBe('/TechyPlayer/Privacy')
    expect(TECHY_PLAYER_TERMS_PATH).toBe('/TechyPlayer/Terms')
  })

  it('recognises all Techy Player routes in the Cloudflare Worker allowlist', () => {
    expect(isKnownAppPath('/TechyPlayer')).toBe(true)
    expect(isKnownAppPath('/TechyPlayer/')).toBe(true)
    expect(isKnownAppPath('/TechyPlayer/Privacy')).toBe(true)
    expect(isKnownAppPath('/TechyPlayer/Privacy/')).toBe(true)
    expect(isKnownAppPath('/TechyPlayer/Terms')).toBe(true)
    expect(isKnownAppPath('/TechyPlayer/Terms/')).toBe(true)
    expect(isKnownAppPath('/techyplayer')).toBe(true)
    expect(isKnownAppPath('/techyplayer/privacy')).toBe(true)
    expect(isKnownAppPath('/techyplayer/terms')).toBe(true)
  })
})

describe('Techy Player Landing Page (/TechyPlayer)', () => {
  it('renders the landing page at /TechyPlayer with English by default', async () => {
    renderAt('/TechyPlayer')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Techy Player' }),
    ).toBeInTheDocument()

    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/TechyPlayer$/)

    const mainTitle = screen.getByRole('heading', { level: 1, name: 'Techy Player' })
    expect(mainTitle).toBeInTheDocument()

    // Download buttons point to GitHub Releases without APKPure links
    const releaseLinks = screen.getAllByRole('link', { name: /GitHub/i })
    expect(releaseLinks.length).toBeGreaterThanOrEqual(1)
    expect(releaseLinks[0]).toHaveAttribute('href', 'https://github.com/TechVisionDZ/techy-player/releases')
  })

  it('switches between Arabic (RTL), English, French, and Russian in place', async () => {
    render(
      <MemoryRouter initialEntries={['/TechyPlayer']}>
        <TechyPlayerPage />
      </MemoryRouter>,
    )

    // Switch to Arabic
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }))
    const arArticle = screen.getByRole('article')
    expect(arArticle).toHaveAttribute('lang', 'ar')
    expect(arArticle).toHaveAttribute('dir', 'rtl')

    // Switch to French
    fireEvent.click(screen.getByRole('button', { name: 'Français' }))
    const frArticle = screen.getByRole('article')
    expect(frArticle).toHaveAttribute('lang', 'fr')
    expect(frArticle).toHaveAttribute('dir', 'ltr')

    // Switch to Russian
    fireEvent.click(screen.getByRole('button', { name: 'Русский' }))
    const ruArticle = screen.getByRole('article')
    expect(ruArticle).toHaveAttribute('lang', 'ru')
    expect(ruArticle).toHaveAttribute('dir', 'ltr')

    // Switch back to English
    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    const enArticle = screen.getByRole('article')
    expect(enArticle).toHaveAttribute('lang', 'en')
    expect(enArticle).toHaveAttribute('dir', 'ltr')
  })
})

describe('Techy Player Privacy Policy Page (/TechyPlayer/Privacy)', () => {
  it('renders the privacy policy page with official contact email', async () => {
    render(
      <MemoryRouter initialEntries={['/TechyPlayer/Privacy']}>
        <TechyPlayerPrivacyPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Privacy Policy — Techy Player' }),
    ).toBeInTheDocument()

    expect(
      screen.getAllByText(/techyplayer@techvisiondz\.com/)[0],
    ).toBeInTheDocument()

    expect(
      screen.getAllByText(/LRCLIB/)[0],
    ).toBeInTheDocument()
  })

  it('switches privacy policy language to Arabic with RTL layout', () => {
    render(
      <MemoryRouter initialEntries={['/TechyPlayer/Privacy']}>
        <TechyPlayerPrivacyPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'العربية' }))

    const article = screen.getByRole('article')
    expect(article).toHaveAttribute('lang', 'ar')
    expect(article).toHaveAttribute('dir', 'rtl')

    expect(
      screen.getByRole('heading', { level: 1, name: 'سياسة الخصوصية — Techy Player' }),
    ).toBeInTheDocument()
  })
})

describe('Techy Player Terms of Service Page (/TechyPlayer/Terms)', () => {
  it('renders the terms of service page with licensing and contact info', async () => {
    render(
      <MemoryRouter initialEntries={['/TechyPlayer/Terms']}>
        <TechyPlayerTermsPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Terms of Service — Techy Player' }),
    ).toBeInTheDocument()

    expect(
      screen.getByText(/techyplayer@techvisiondz\.com/),
    ).toBeInTheDocument()
  })

  it('switches terms language to Russian', () => {
    render(
      <MemoryRouter initialEntries={['/TechyPlayer/Terms']}>
        <TechyPlayerTermsPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Русский' }))

    const article = screen.getByRole('article')
    expect(article).toHaveAttribute('lang', 'ru')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Условия использования — Techy Player' }),
    ).toBeInTheDocument()
  })
})
