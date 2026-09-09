import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

// ---------------------------------------------------------------------------
// Affiliate disclosure contract: articles carrying an affiliate_link_id must
// render the disclosure; articles without one must NOT render it.
// ---------------------------------------------------------------------------

const NO_AUTH: AuthState = {
  loading: false,
  session: null,
  isAdmin: false,
  aal: null,
  nextAal: 'aal1',
  mfaNeeded: false,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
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

function renderView(article: Article) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleView article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('AffiliateDisclosure', () => {
  it('renders the disclosure when the article has an affiliate link', () => {
    renderView(makeArticle({ affiliateLinkId: 'link-1' }))
    expect(screen.getByText(/روابط إحالة/i)).toBeInTheDocument()
    expect(screen.getByText(/عمولة/i)).toBeInTheDocument()
  })

  it('renders NO disclosure when the article has no affiliate link', () => {
    renderView(makeArticle({ affiliateLinkId: null }))
    expect(screen.queryByText(/روابط إحالة/i)).not.toBeInTheDocument()
  })

  it('renders NO disclosure when affiliateLinkId is undefined', () => {
    const article = makeArticle()
    delete article.affiliateLinkId
    renderView(article)
    expect(screen.queryByText(/روابط إحالة/i)).not.toBeInTheDocument()
  })
})