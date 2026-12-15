import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import App from '../App'
import { AppTermsPage } from '../pages/AppTermsPage'
import { NoorTermsPage } from '../pages/NoorTermsPage'
import { NoteyTermsPage } from '../pages/NoteyTermsPage'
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

function renderAt(path: string) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

function renderPage(Component: () => ReactNode, path: string) {
  window.history.pushState({}, '', path)
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={<Component />} />
      </Routes>
    </MemoryRouter>,
  )
}

interface Case {
  name: string
  path: string
  privacyPath: string
  arabicTitle: string
  englishTitle: string
  frenchTitle: string
  russianTitle: string
  packageName: string
  contactEmail: string
  Component: () => ReactNode
}

const CASES: Case[] = [
  {
    name: 'TECH VISION DZ app',
    path: '/app/terms',
    privacyPath: '/app/privacy',
    arabicTitle: 'شروط استخدام تطبيق TECH VISION DZ',
    englishTitle: 'TECH VISION DZ App Terms of Service',
    frenchTitle: 'Conditions d’utilisation de l’application TECH VISION DZ',
    russianTitle: 'Условия использования приложения TECH VISION DZ',
    packageName: 'com.techvisiondz.app',
    contactEmail: 'contact@techvisiondz.com',
    Component: AppTermsPage,
  },
  {
    name: 'NOOR',
    path: '/Noor/Terms',
    privacyPath: '/Noor/Privacy',
    arabicTitle: 'شروط استخدام NOOR',
    englishTitle: 'NOOR Terms of Service',
    frenchTitle: 'Conditions d’utilisation de NOOR',
    russianTitle: 'Условия использования NOOR',
    packageName: 'dz.techvision.noor',
    contactEmail: 'noor@techvisiondz.com',
    Component: NoorTermsPage,
  },
  {
    name: 'Notey',
    path: '/Notey/Terms',
    privacyPath: '/Notey/Privacy',
    arabicTitle: 'شروط استخدام Notey',
    englishTitle: 'Notey Terms of Service',
    frenchTitle: 'Conditions d’utilisation de Notey',
    russianTitle: 'Условия использования Notey',
    packageName: 'com.techvisiondz.notey',
    contactEmail: 'privacy@techvisiondz.com',
    Component: NoteyTermsPage,
  },
]

describe('app Terms of Service pages', () => {
  it.each(CASES)(
    '$name renders Arabic first with RTL, complete anchors and a Privacy Policy link',
    async (testCase) => {
      renderPage(testCase.Component, testCase.path)

      const article = screen.getByRole('article')
      expect(
        screen.getByRole('heading', { level: 1, name: testCase.arabicTitle }),
      ).toBeInTheDocument()
      expect(article).toHaveAttribute('lang', 'ar')
      expect(article).toHaveAttribute('dir', 'rtl')

      await waitFor(() => {
        expect(document.documentElement.lang).toBe('ar')
        expect(document.documentElement.dir).toBe('rtl')
        expect(document.title).toBe(`${testCase.arabicTitle} | TECH VISION DZ`)
      })

      expect(
        document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      ).toMatch(new RegExp(`${testCase.path}$`))

      const text = article.textContent ?? ''
      expect(text).toContain(testCase.packageName)
      expect(text).toContain('15 ديسمبر 2026')
      expect(
        article.querySelector(`a[href="${testCase.privacyPath}"]`),
      ).not.toBeNull()
      expect(
        article.querySelector(`a[href="mailto:${testCase.contactEmail}"]`),
      ).not.toBeNull()

      const tocLinks = Array.from(
        article.querySelectorAll<HTMLAnchorElement>('.app-policy__toc a'),
      )
      expect(tocLinks.length).toBe(14)
      for (const link of tocLinks) {
        const id = (link.getAttribute('href') ?? '').replace('#', '')
        expect(document.getElementById(id)).not.toBeNull()
      }
    },
  )

  it.each(CASES)('$name switches between all four languages in place', (testCase) => {
    renderPage(testCase.Component, testCase.path)

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(
      screen.getByRole('heading', { level: 1, name: testCase.englishTitle }),
    ).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveAttribute('lang', 'en')
    expect(screen.getByRole('article')).toHaveAttribute('dir', 'ltr')

    fireEvent.click(screen.getByRole('button', { name: 'Français' }))
    expect(
      screen.getByRole('heading', { level: 1, name: testCase.frenchTitle }),
    ).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveAttribute('lang', 'fr')

    fireEvent.click(screen.getByRole('button', { name: 'Русский' }))
    expect(
      screen.getByRole('heading', { level: 1, name: testCase.russianTitle }),
    ).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveAttribute('lang', 'ru')
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(new RegExp(`${testCase.path}$`))
  })

  it('keeps each app document specific to its verified functionality', () => {
    renderPage(AppTermsPage, '/app/terms')
    const appText = screen.getByRole('article').textContent ?? ''
    expect(appText).toContain('قراءة فقط')
    expect(appText).toContain('Firebase Cloud Messaging')
    expect(appText).toContain('لا يحتوي تطبيق TECH VISION DZ على حسابات')

    cleanup()
    renderPage(NoorTermsPage, '/Noor/Terms')
    const noorText = screen.getByRole('article').textContent ?? ''
    expect(noorText).toContain('api.aladhan.com')
    expect(noorText).toContain('everyayah.com')
    expect(noorText).toContain('مواقيت الصلاة')
    expect(noorText).toContain('لا يحتوي NOOR على حسابات')

    cleanup()
    renderPage(NoteyTermsPage, '/Notey/Terms')
    const noteyText = screen.getByRole('article').textContent ?? ''
    expect(noteyText).toContain('android.permission.INTERNET')
    expect(noteyText).toContain('ZIP')
    expect(noteyText).toContain('تحتفظ بملكية الملاحظات')
  })

  it('serves all three Terms routes through the app router', async () => {
    for (const testCase of CASES) {
      renderAt(testCase.path)
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: testCase.arabicTitle,
        }),
      ).toBeInTheDocument()
      expect(screen.getByTestId('public-layout')).toBeInTheDocument()
      cleanup()
      document.head.innerHTML = ''
    }
  })

  it('recognises all three Terms paths in the Worker allowlist', () => {
    for (const testCase of CASES) {
      expect(isKnownAppPath(testCase.path)).toBe(true)
      expect(isKnownAppPath(`${testCase.path}/`)).toBe(true)
    }
  })

})
