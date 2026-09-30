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

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    slug: 'video-article',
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
    ...overrides,
  }
}

function renderCard(article: Article) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleCard article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('ArticleCard uploaded video', () => {
  const uploadVideo = {
    kind: 'upload' as const,
    bucket: 'media',
    storagePath: 'vid/clip.mp4',
  }

  it('never mounts a <video> element, so nothing streams from feed cards', () => {
    const { container } = renderCard(makeArticle({ video: uploadVideo }))
    expect(container.querySelector('video')).toBeNull()
    expect(
      container.querySelector('.article-card__play-icon'),
    ).not.toBeNull()
  })

  it('does not request the media object, only the cover image', () => {
    renderCard(makeArticle({ video: uploadVideo }))
    const img = screen.getByRole('img')
    expect(img.getAttribute('src')).toBe(
      'https://cjkfpnblatwnuqfwabwm.supabase.co/cover.jpg',
    )
    expect(img.getAttribute('src')).not.toContain('clip.mp4')
  })

  it('keeps lazy loading and async decoding on card covers', () => {
    renderCard(makeArticle())
    const img = screen.getByRole('img')
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('decoding', 'async')
  })
})
