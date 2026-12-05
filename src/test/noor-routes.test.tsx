import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { Outlet } from 'react-router-dom'
import App from '../App'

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
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
  window.history.pushState({}, '', '/')
})

describe('App exact NOOR routing', () => {
  it('serves the NOOR landing page at the exact /Noor route', async () => {
    renderAt('/Noor')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'NOOR — تطبيق القرآن والأذكار',
      }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('public-layout')).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/Noor$/)
    expect(
      screen
        .getByRole('link', { name: /تحميل تطبيق NOOR .* مباشرة/ })
        .getAttribute('href'),
    ).toBe(
      'https://github.com/TechVisionDZ/Noor/releases/latest/download/app-release.apk',
    )
    expect(
      Array.from(document.querySelectorAll('a')).filter((link) =>
        link.getAttribute('href')?.endsWith('.apk'),
      ),
    ).toHaveLength(1)
  })

  it('serves the NOOR privacy policy at the exact /Noor/Privacy route', async () => {
    renderAt('/Noor/Privacy')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'سياسة خصوصية NOOR',
      }),
    ).toBeInTheDocument()
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/Noor\/Privacy$/)
    expect(
      screen.getByRole('link', { name: 'noor@techvisiondz.com' }),
    ).toHaveAttribute('href', 'mailto:noor@techvisiondz.com')
  })

  it.each([
    ['/Noor', 'NOOR — تطبيق القرآن والأذكار'],
    ['/Noor/Privacy', 'سياسة خصوصية NOOR'],
  ])(
    'resolves %s again on a fresh mount (direct navigation / refresh)',
    async (path, heading) => {
      renderAt(path)
      expect(
        await screen.findByRole('heading', { level: 1, name: heading }),
      ).toBeInTheDocument()

      cleanup()
      document.head.innerHTML = ''
      renderAt(path)
      expect(
        await screen.findByRole('heading', { level: 1, name: heading }),
      ).toBeInTheDocument()
    },
  )
})
