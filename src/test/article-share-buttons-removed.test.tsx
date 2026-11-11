import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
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

function renderArticle(article: Article = makeArticle()) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={makeAuthState()}>
        <ArticleView article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('article social sharing section is removed', () => {
  it('renders no share container or share destinations', () => {
    const { container } = renderArticle()

    expect(container.querySelector('.share-buttons')).toBeNull()

    const hrefs = Array.from(container.querySelectorAll('a')).map(
      (link) => link.getAttribute('href') ?? '',
    )
    expect(hrefs.some((href) => href.includes('facebook.com/sharer'))).toBe(false)
    expect(hrefs.some((href) => href.includes('twitter.com/intent'))).toBe(false)
    expect(hrefs.some((href) => href.includes('api.whatsapp.com'))).toBe(false)
    expect(hrefs.some((href) => href.includes('t.me/share'))).toBe(false)
  })

  it('renders no copy-link button', () => {
    const { container } = renderArticle()
    const labels = Array.from(container.querySelectorAll('button')).map(
      (button) => button.textContent?.trim(),
    )
    expect(labels).not.toContain('نسخ الرابط')
  })

  it('still renders the article content and the save action', () => {
    const { container, getByText } = renderArticle()

    expect(getByText('عنوان المقال')).toBeInTheDocument()
    expect(getByText('فقرة أولى')).toBeInTheDocument()
    expect(container.querySelector('.article__actions .save-btn')).not.toBeNull()
  })
})
