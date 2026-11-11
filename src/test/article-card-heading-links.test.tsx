import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

vi.mock('../lib/supabase/storage', () => ({
  getPublicMediaUrl: (bucket: string, path: string) =>
    `https://cjkfpnblatwnuqfwabwm.supabase.co/storage/v1/object/public/${bucket}/${path}`,
}))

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

function makeArticle(): Article {
  return {
    id: 'a1',
    slug: 'card-article',
    title: 'عنوان المقال',
    excerpt: 'ملخص',
    coverImage: 'https://cjkfpnblatwnuqfwabwm.supabase.co/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content: ['فقرة أولى'],
    featured: false,
  }
}

function renderCard(headingLevel?: 2 | 3) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleCard article={makeArticle()} headingLevel={headingLevel} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('ArticleCard links and heading level', () => {
  it('links to the canonical trailing-slash article URL', () => {
    renderCard()
    const links = screen.getAllByRole('link')
    const articleLinks = links.filter((link) =>
      (link.getAttribute('href') ?? '').includes('/article/'),
    )
    expect(articleLinks.length).toBeGreaterThan(0)
    for (const link of articleLinks) {
      expect(link.getAttribute('href')).toBe('/article/card-article/')
    }
  })

  it('renders an H3 title by default', () => {
    renderCard()
    expect(
      screen.getByRole('heading', { level: 3, name: 'عنوان المقال' }),
    ).toBeInTheDocument()
  })

  it('renders an H2 title when promoted for a page hero', () => {
    renderCard(2)
    expect(
      screen.getByRole('heading', { level: 2, name: 'عنوان المقال' }),
    ).toBeInTheDocument()
  })
})
