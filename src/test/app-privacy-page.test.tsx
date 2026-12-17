import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppPrivacyPage } from '../pages/AppPrivacyPage'
import { appRelease } from '../lib/app-release'

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/app/privacy']}>
      <AppPrivacyPage />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppPrivacyPage (/app/privacy)', () => {
  it('renders Arabic first with lang="ar", RTL and exact app metadata', () => {
    renderPage()

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'سياسة خصوصية تطبيق TECH VISION DZ',
    })
    const article = screen.getByRole('article')

    expect(heading).toBeInTheDocument()
    expect(article).toHaveAttribute('lang', 'ar')
    expect(article).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.title).toBe('سياسة خصوصية التطبيق | TECH VISION DZ')

    const text = article.textContent ?? ''
    expect(text).toContain(appRelease.packageName)
    expect(text).toContain(appRelease.version)
    expect(text).toContain('android.permission.INTERNET')
    expect(text).toContain('android.permission.POST_NOTIFICATIONS')
    expect(text).toContain('Supabase')
    expect(text).toContain('privacy@techvisiondz.com')
  })

  it('describes the read-only v1.5.1 app without removed account or installer disclosures', () => {
    renderPage()
    const text = screen.getByRole('article').textContent ?? ''
    expect(text).toContain('للقراءة فقط')
    expect(text).toContain('news')
    const googleLink = screen
      .getByRole('article')
      .querySelector('a[href="https://policies.google.com/privacy"]')
    expect(googleLink).not.toBeNull()
    const tocLinks = Array.from(
      screen.getByRole('article').querySelectorAll('.app-policy__toc a'),
    )
    expect(tocLinks).toHaveLength(12)
    for (const link of tocLinks) {
      const id = link.getAttribute('href')?.slice(1) ?? ''
      expect(document.getElementById(id)).not.toBeNull()
    }
    expect(tocLinks.some((link) => link.getAttribute('href') === '#changes')).toBe(
      true,
    )
    expect(text).not.toContain('saved_articles')
    expect(text).not.toContain('Supabase Auth')
    expect(text).not.toContain('Google Sign-In')
    expect(text).not.toContain('REQUEST_INSTALL_PACKAGES')
    expect(text).not.toContain('FileProvider')
    expect(text).not.toContain('حذف الحساب')
    expect(text).not.toContain('جلسة الدخول')
  })

  it('switches to English in place and updates document lang/dir', async () => {
    renderPage()
    const englishButton = screen.getByRole('button', { name: 'English' })

    fireEvent.click(englishButton)

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
      expect(document.documentElement.dir).toBe('rtl')
    })

    const article = screen.getByRole('article')
    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'TECH VISION DZ App Privacy Policy',
    })

    expect(heading).toBeInTheDocument()
    expect(article).toHaveAttribute('lang', 'en')
    expect(article).toHaveAttribute('dir', 'ltr')
    expect(document.title).toBe('App Privacy Policy | TECH VISION DZ')

    const text = article.textContent ?? ''
    expect(text).toContain(appRelease.packageName)
    expect(text).toContain(appRelease.version)
    expect(text).toContain('android.permission.INTERNET')
    expect(text).toContain('android.permission.POST_NOTIFICATIONS')
    expect(text).toContain('privacy@techvisiondz.com')
  })

  it('renders the French and Russian versions in place', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Français' }))
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Politique de confidentialité de l’application TECH VISION DZ',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('article').textContent).toContain('news')

    fireEvent.click(screen.getByRole('button', { name: 'Русский' }))
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Политика конфиденциальности приложения TECH VISION DZ',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('article').textContent).toContain('news')
  })
})
