import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: {
    storage: {
      from: () => ({
        getPublicUrl: () => ({ data: { publicUrl: 'https://example.com/cover.jpg' } }),
      }),
    },
  },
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
    slug: 'direction-article',
    title: 'A translated headline',
    excerpt: 'A translated summary',
    coverImage: 'https://example.com/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content: ['A translated body paragraph.'],
    featured: false,
  }
}

function renderView(language: 'arq' | 'ar' | 'en' | 'fr' | 'ru') {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleView article={makeArticle()} language={language} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('article content direction', () => {
  it('reads LTR with its own language for French content', () => {
    const { container } = renderView('fr')

    for (const selector of ['.article__title', '.article__lead', '.article__content']) {
      const el = container.querySelector(selector)
      expect(el).toHaveAttribute('dir', 'ltr')
      expect(el).toHaveAttribute('lang', 'fr')
    }
  })

  it('uses the SEO language code for English content', () => {
    const { container } = renderView('en')
    expect(container.querySelector('.article__title')).toHaveAttribute('lang', 'en')
    expect(container.querySelector('.article__content')).toHaveAttribute('dir', 'ltr')
  })

  it('keeps RTL for Arabic content', () => {
    const { container } = renderView('ar')
    expect(container.querySelector('.article__title')).toHaveAttribute('dir', 'rtl')
    expect(container.querySelector('.article__content')).toHaveAttribute('lang', 'ar')
  })

  it('uses the Algerian SEO code for Darija content', () => {
    const { container } = renderView('arq')
    expect(container.querySelector('.article__content')).toHaveAttribute('lang', 'ar-DZ')
    expect(container.querySelector('.article__content')).toHaveAttribute('dir', 'rtl')
  })
})
