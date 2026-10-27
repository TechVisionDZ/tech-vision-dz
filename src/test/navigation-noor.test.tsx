import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Header } from '../components/Header'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { mainNav } from '../lib/nav'
import { NOOR_HOME_PATH } from '../lib/noor-routes'

const NOOR_NAV_LABEL = 'تطبيق نور'

const authState: AuthState = {
  loading: false,
  session: null,
  isAdmin: false,
  aal: null,
  nextAal: null,
  mfaNeeded: false,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
}

function renderHeader(path = '/') {
  return render(
    <AuthContext.Provider value={authState}>
      <MemoryRouter initialEntries={[path]}>
        <Header />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  // jsdom does not implement matchMedia, which ThemeToggle reads on mount.
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Main navigation: تطبيق نور', () => {
  it('adds the Noor app after the main app entry without duplicating it', () => {
    const noorItems = mainNav.filter((item) => item.label === NOOR_NAV_LABEL)

    expect(noorItems).toEqual([{ label: NOOR_NAV_LABEL, to: NOOR_HOME_PATH }])
    expect(NOOR_HOME_PATH).toBe('/Noor')

    const labels = mainNav.map((item) => item.label)
    expect(labels[labels.indexOf('التطبيق') + 1]).toBe(NOOR_NAV_LABEL)
  })

  it('renders the link in the desktop navigation', () => {
    renderHeader()

    const nav = screen.getByRole('navigation', { name: 'التنقل الرئيسي' })
    const link = within(nav).getByRole('link', { name: NOOR_NAV_LABEL })

    expect(link).toHaveAttribute('href', '/Noor')

    // Existing navigation items are still rendered alongside it.
    for (const item of mainNav) {
      expect(within(nav).getByRole('link', { name: item.label })).toHaveAttribute(
        'href',
        item.to,
      )
    }
  })

  it('marks the link active on the /Noor route', () => {
    renderHeader('/Noor')

    const nav = screen.getByRole('navigation', { name: 'التنقل الرئيسي' })
    const link = within(nav).getByRole('link', { name: NOOR_NAV_LABEL })

    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link.className).toContain('header__link--active')
  })

  it('renders the link in the mobile menu and closes it when followed', () => {
    renderHeader()

    const toggle = screen.getByRole('button', { name: 'فتح قائمة التنقل' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    const mobileNav = screen.getByRole('navigation', { name: 'قائمة الهاتف' })
    const link = within(mobileNav).getByRole('link', { name: NOOR_NAV_LABEL })

    expect(link).toHaveAttribute('href', '/Noor')

    for (const item of mainNav) {
      expect(
        within(mobileNav).getByRole('link', { name: item.label }),
      ).toHaveAttribute('href', item.to)
    }

    fireEvent.click(link)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})
