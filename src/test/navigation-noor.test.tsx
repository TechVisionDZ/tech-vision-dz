import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { Header } from '../components/Header'
import { SiteMenu } from '../components/SiteMenu'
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

// Mirrors PublicLayout: the header trigger and the drawer share one open state.
function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Header
        menuOpen={open}
        onOpenMenu={() => setOpen(true)}
        onCloseMenu={() => setOpen(false)}
      />
      <SiteMenu open={open} onClose={() => setOpen(false)} />
    </>
  )
}

function renderHeader(path = '/') {
  return render(
    <AuthContext.Provider value={authState}>
      <MemoryRouter initialEntries={[path]}>
        <Harness />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function openDrawer() {
  const toggle = screen.getByRole('button', { name: 'فتح قائمة التنقل' })
  fireEvent.click(toggle)
  return toggle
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

  it('renders the link in the navigation drawer', () => {
    renderHeader()
    openDrawer()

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
    openDrawer()

    const nav = screen.getByRole('navigation', { name: 'التنقل الرئيسي' })
    const link = within(nav).getByRole('link', { name: NOOR_NAV_LABEL })

    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link.className).toContain('site-menu__link--active')
  })

  it('opens from the header trigger and closes when a link is followed', () => {
    renderHeader()

    const toggle = openDrawer()
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    const dialog = screen.getByRole('dialog', { name: 'قائمة التنقل' })
    const link = within(dialog).getByRole('link', { name: NOOR_NAV_LABEL })

    expect(link).toHaveAttribute('href', '/Noor')

    fireEvent.click(link)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes on Escape and from the close button', () => {
    renderHeader()

    const toggle = openDrawer()
    const dialog = screen.getByRole('dialog', { name: 'قائمة التنقل' })

    expect(dialog.className).toContain('is-open')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(dialog.className).not.toContain('is-open')

    fireEvent.click(toggle)
    expect(dialog.className).toContain('is-open')

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'إغلاق قائمة التنقل' }),
    )
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(dialog.className).not.toContain('is-open')
  })
})
