import { afterEach, describe, expect, it } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { TermsPage } from '../pages/TermsPage'
import { CopyrightPolicyPage } from '../pages/CopyrightPolicyPage'
import { Footer } from '../components/Footer'
import { footerNav } from '../lib/nav'

function LegalRoutes() {
  return (
    <Routes>
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/copyright-policy" element={<CopyrightPolicyPage />} />
    </Routes>
  )
}

function renderLegalPage(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LegalRoutes />
    </MemoryRouter>,
  )
}

function canonicalHref(): string {
  return (
    document.head
      .querySelector('link[rel="canonical"]')
      ?.getAttribute('href') ?? ''
  )
}

function hreflangHref(code: string): string {
  const links = Array.from(
    document.head.querySelectorAll('link[rel="alternate"][hreflang]'),
  )
  return (
    links
      .find((link) => link.getAttribute('hreflang') === code)
      ?.getAttribute('href') ?? ''
  )
}

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('Terms and Conditions page', () => {
  it('renders Arabic first with RTL, shared chrome and complete metadata', async () => {
    renderLegalPage('/terms')

    const article = screen.getByRole('article')
    expect(
      screen.getByRole('heading', { level: 1, name: 'شروط الاستخدام' }),
    ).toBeInTheDocument()
    expect(article).toHaveAttribute('lang', 'ar')
    expect(article).toHaveAttribute('dir', 'rtl')

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
      expect(document.documentElement.dir).toBe('rtl')
      expect(document.title).toBe('شروط الاستخدام | TECH VISION DZ')
    })

    // Table of contents mirrors the rendered sections and links to anchors.
    const toc = screen.getByRole('navigation', { name: 'محتويات الصفحة' })
    const tocLinks = within(toc).getAllByRole('link')
    expect(tocLinks.length).toBeGreaterThanOrEqual(11)
    expect(tocLinks[0]).toHaveAttribute('href', '#terms-introduction')

    // Every section is present with a matching heading id.
    const sections = article.querySelectorAll('section.legal-section')
    expect(sections.length).toBe(tocLinks.length)

    // Meaningful last-updated date rather than a vague placeholder.
    const updated = article.querySelector('time')
    expect(updated).toHaveAttribute('dateTime', '2026-10-29')
    expect(updated).toHaveTextContent('29 أكتوبر 2026')

    // Confirmed contact address only.
    expect(article.textContent).toContain('contact@techvisiondz.com')

    // Self-referencing canonical plus Arabic/English hreflang pair.
    expect(canonicalHref()).toMatch(/\/terms$/)
    expect(hreflangHref('ar')).toMatch(/\/terms$/)
    expect(hreflangHref('en')).toMatch(/\/terms\?lang=en$/)
    expect(hreflangHref('x-default')).toMatch(/\/terms$/)
  })

  it('renders English at ?lang=en with LTR, English metadata and cross-links that keep the language', async () => {
    renderLegalPage('/terms?lang=en')

    const article = screen.getByRole('article')
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Terms and Conditions',
      }),
    ).toBeInTheDocument()
    expect(article).toHaveAttribute('lang', 'en')
    expect(article).toHaveAttribute('dir', 'ltr')

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
      expect(document.documentElement.dir).toBe('ltr')
      expect(document.title).toBe('Terms and Conditions | TECH VISION DZ')
    })

    expect(canonicalHref()).toMatch(/\/terms\?lang=en$/)
    expect(hreflangHref('ar')).toMatch(/\/terms$/)
    expect(hreflangHref('en')).toMatch(/\/terms\?lang=en$/)

    // The Arabic option keeps the base path, and related legal links retain
    // ?lang=en so readers do not lose their chosen language.
    expect(screen.getByRole('link', { name: 'العربية' })).toHaveAttribute(
      'href',
      '/terms',
    )
    expect(
      screen.getByRole('link', { name: 'Copyright Policy' }),
    ).toHaveAttribute('href', '/copyright-policy?lang=en')
    expect(
      screen.getByRole('link', { name: 'Privacy Policy' }),
    ).toHaveAttribute('href', '/privacy-policy?lang=en')
  })
})

describe('Copyright Policy page', () => {
  it('renders Arabic first with RTL and the complete policy scope', async () => {
    renderLegalPage('/copyright-policy')

    const article = screen.getByRole('article')
    expect(
      screen.getByRole('heading', { level: 1, name: 'سياسة حقوق النشر' }),
    ).toBeInTheDocument()
    expect(article).toHaveAttribute('lang', 'ar')
    expect(article).toHaveAttribute('dir', 'rtl')

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
      expect(document.documentElement.dir).toBe('rtl')
      expect(document.title).toBe('سياسة حقوق النشر | TECH VISION DZ')
    })

    expect(canonicalHref()).toMatch(/\/copyright-policy$/)
    expect(hreflangHref('ar')).toMatch(/\/copyright-policy$/)
    expect(hreflangHref('en')).toMatch(/\/copyright-policy\?lang=en$/)

    const text = article.textContent ?? ''
    // Copyright notice, reporting path and the internal-review caveat.
    expect(text).toContain('© 2026 TECH VISION DZ')
    expect(text).toContain('contact@techvisiondz.com')
    expect(text).toContain('إجراء المراجعة الداخلي')
    expect(text).toContain('29 أكتوبر 2026')

    expect(
      screen.getByRole('link', { name: 'شروط الاستخدام' }),
    ).toHaveAttribute('href', '/terms')
  })

  it('renders English at ?lang=en with LTR and related links that preserve the language', async () => {
    renderLegalPage('/copyright-policy?lang=en')

    const article = screen.getByRole('article')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Copyright Policy' }),
    ).toBeInTheDocument()
    expect(article).toHaveAttribute('lang', 'en')
    expect(article).toHaveAttribute('dir', 'ltr')

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
      expect(document.title).toBe('Copyright Policy | TECH VISION DZ')
    })

    expect(canonicalHref()).toMatch(/\/copyright-policy\?lang=en$/)
    expect(screen.getByRole('link', { name: 'العربية' })).toHaveAttribute(
      'href',
      '/copyright-policy',
    )
    expect(
      screen.getByRole('link', { name: 'Terms and Conditions' }),
    ).toHaveAttribute('href', '/terms?lang=en')
  })

  it('keeps the selected language when moving between legal pages', async () => {
    renderLegalPage('/terms')

    // Switch to English through the visible language switcher.
    fireEvent.click(screen.getByRole('link', { name: 'English' }))

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'Terms and Conditions',
        }),
      ).toBeInTheDocument()
    })

    // Follow the related Copyright Policy link.
    fireEvent.click(screen.getByRole('link', { name: 'Copyright Policy' }))

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Copyright Policy' }),
      ).toBeInTheDocument()
      expect(document.documentElement.lang).toBe('en')
    })
    expect(canonicalHref()).toMatch(/\/copyright-policy\?lang=en$/)
  })
})

describe('Legal navigation', () => {
  it('lists Terms, Copyright Policy and Privacy Policy in the footer', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'روابط الصفحة' })
    expect(within(nav).getByRole('link', { name: 'شروط الاستخدام' })).toHaveAttribute(
      'href',
      '/terms',
    )
    expect(
      within(nav).getByRole('link', { name: 'سياسة حقوق النشر' }),
    ).toHaveAttribute('href', '/copyright-policy')
    expect(
      within(nav).getByRole('link', { name: 'سياسة الخصوصية' }),
    ).toHaveAttribute('href', '/privacy-policy')
  })

  it('keeps every footer legal destination unique', () => {
    const legalPaths = footerNav
      .map((item) => item.to)
      .filter((path) =>
        ['/terms', '/copyright-policy', '/privacy-policy'].includes(path),
      )
    expect(new Set(legalPaths).size).toBe(legalPaths.length)
    expect(legalPaths).toEqual([
      '/privacy-policy',
      '/terms',
      '/copyright-policy',
    ])
  })
})
