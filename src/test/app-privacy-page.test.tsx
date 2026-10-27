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
    expect(text).toContain('android.permission.REQUEST_INSTALL_PACKAGES')
    expect(text).toContain('Supabase')
    expect(text).toContain('privacy@techvisiondz.com')
  })

  it('switches to English in place and updates document lang/dir', async () => {
    renderPage()
    const englishButton = screen.getByRole('button', { name: 'English' })

    fireEvent.click(englishButton)

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
      expect(document.documentElement.dir).toBe('ltr')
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
    expect(text).toContain('android.permission.REQUEST_INSTALL_PACKAGES')
    expect(text).toContain('privacy@techvisiondz.com')
  })
})
