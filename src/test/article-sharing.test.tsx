import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { articleLanguagePath, canonicalUrl } from '../lib/origin'
import type { Article } from '../types'

vi.mock('../lib/supabase/queries', () => ({
  resolveAffiliateLinkById: vi.fn().mockResolvedValue(null),
}))

function makeAuthState(): AuthState {
  return {
    loading: false,
    session: null,
    isAdmin: false,
    aal: null,
    nextAal: null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
  }
}

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    slug: 'test-article',
    title: 'عنوان المقال',
    excerpt: 'ملخص',
    coverImage: 'https://example.com/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content: ['فقرة أولى'],
    featured: false,
    ...overrides,
  }
}

// Anonymous visitor: the auth context carries no session, exactly like a
// first-time reader. Sharing must work for that state.
function renderArticle(article: Article = makeArticle()) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={makeAuthState()}>
        <ArticleView article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

// The canonical URL is what the application itself would produce: the origin
// comes from VITE_SITE_URL when configured, otherwise the browser origin.
function canonicalArticleUrl(): string {
  return canonicalUrl(articleLanguagePath('arq', 'test-article'))
}

describe('anonymous article sharing', () => {
  beforeEach(() => {
    document.documentElement.lang = 'ar-DZ'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders the share section without a session', () => {
    const { container } = renderArticle()
    expect(container.querySelector('.article-share')).not.toBeNull()
    expect(screen.getByText('شارك المقال')).toBeInTheDocument()
  })

  it('builds every share URL from the canonical article URL', () => {
    const { container } = renderArticle()
    const encodedUrl = encodeURIComponent(canonicalArticleUrl())
    const encodedTitle = encodeURIComponent('عنوان المقال')
    const href = (match: string) =>
      container.querySelector(`a[href*="${match}"]`)?.getAttribute('href')

    expect(href('facebook.com/sharer/sharer.php')).toBe(
      `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    )
    expect(href('api.whatsapp.com/send')).toBe(
      `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
    )
    expect(href('t.me/share/url')).toBe(
      `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    )
    expect(href('twitter.com/intent/tweet')).toBe(
      `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    )
    expect(href('mailto:')).toBe(
      `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
    )
  })

  it('opens external share destinations with secure attributes', () => {
    const { container } = renderArticle()
    const external = Array.from(
      container.querySelectorAll<HTMLAnchorElement>(
        '.article-share__list a.article-share__button',
      ),
    )
    expect(external.length).toBeGreaterThan(0)
    for (const link of external) {
      if (link.getAttribute('href')?.startsWith('mailto:')) {
        // Email opens the visitor's client in place; it is not an external tab.
        expect(link.getAttribute('target')).toBeNull()
        continue
      }
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    }
  })

  it('copies the canonical URL and confirms it locally', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    const { container } = renderArticle()
    const copy = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.article-share__button'),
    ).find((button) => button.textContent?.includes('نسخ الرابط'))
    expect(copy).toBeDefined()

    fireEvent.click(copy!)
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(canonicalArticleUrl()),
    )
    expect(await screen.findByText('تم نسخ الرابط')).toBeInTheDocument()
  })

  it('offers the native share sheet when the browser supports it', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', {
      value: share,
      configurable: true,
    })

    const { container } = renderArticle()
    const native = await waitFor(() => {
      const button = container.querySelector<HTMLButtonElement>(
        '.article-share__button--native',
      )
      expect(button).not.toBeNull()
      return button!
    })

    fireEvent.click(native)
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith({
        title: 'عنوان المقال',
        url: canonicalArticleUrl(),
      }),
    )
  })
})
