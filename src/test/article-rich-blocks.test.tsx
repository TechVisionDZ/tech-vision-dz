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

function makeArticle(content: string[]): Article {
  return {
    id: 'a1',
    slug: 'rich-blocks',
    title: 'مقال',
    excerpt: 'ملخص',
    coverImage: 'https://example.com/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content,
    featured: false,
  }
}

describe('article rich blocks', () => {
  it('renders headings, lists, quotations and bare links', () => {
    const { container } = render(
      <MemoryRouter>
        <AuthContext.Provider value={NO_AUTH}>
          <ArticleView
            article={makeArticle([
              'فقرة تمهيدية',
              '## عنوان فرعي',
              '- بند أول',
              '- بند ثانٍ',
              '> اقتباس',
              'زر https://example.com للمزيد',
            ])}
          />
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    const body = container.querySelector('.article__content')!
    expect(body.querySelector('h2')?.textContent).toBe('عنوان فرعي')
    expect(body.querySelectorAll('ul > li')).toHaveLength(2)

    const quote = body.querySelector('blockquote')
    expect(quote?.textContent).toBe('اقتباس')

    const link = body.querySelector('a[href="https://example.com"]')
    expect(link).not.toBeNull()
    expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow')
    expect(link).toHaveAttribute('target', '_blank')
  })
})
