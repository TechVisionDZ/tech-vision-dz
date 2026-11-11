import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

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
    slug: 'gallery-article',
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

describe('article gallery rendering', () => {
  it('renders no gallery container when gallery is empty', () => {
    renderView(makeArticle({ gallery: [] }))
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('renders no gallery container when gallery is undefined', () => {
    renderView(makeArticle())
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('renders multiple gallery images', () => {
    renderView(
      makeArticle({
        gallery: [
          'https://example.com/g1.jpg',
          'https://example.com/g2.jpg',
          'https://example.com/g3.jpg',
        ],
      }),
    )
    const group = screen.getByRole('group')
    expect(group).toBeDefined()
    const images = group.querySelectorAll('img.article__gallery-img')
    expect(images).toHaveLength(3)
    expect(images[0].getAttribute('src')).toBe('https://example.com/g1.jpg')
    expect(images[1].getAttribute('src')).toBe('https://example.com/g2.jpg')
    expect(images[2].getAttribute('src')).toBe('https://example.com/g3.jpg')
  })

  it('keeps the cover rendered independently of the gallery', () => {
    renderView(
      makeArticle({
        gallery: ['https://example.com/g1.jpg'],
      }),
    )
    const cover = document.querySelector('img.article__cover')
    expect(cover).not.toBeNull()
    expect(cover?.getAttribute('src')).toBe('https://example.com/cover.jpg')
  })

  it('supports a video-only article without a gallery', () => {
    renderView(
      makeArticle({
        video: { kind: 'embed', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
      }),
    )
    expect(screen.queryByRole('group')).toBeNull()
    // The YouTube frame is click-to-load: no request to the provider until the
    // visitor asks for the video.
    expect(document.querySelector('.article__video iframe')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'تشغيل الفيديو' }))
    const frame = document.querySelector('.article__video iframe')
    expect(frame).not.toBeNull()
    expect(frame?.getAttribute('src')).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    )
  })

  it('supports video together with a gallery', () => {
    renderView(
      makeArticle({
        video: { kind: 'embed', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
        gallery: ['https://example.com/g1.jpg', 'https://example.com/g2.jpg'],
      }),
    )
    const group = screen.getByRole('group')
    expect(group.querySelectorAll('img.article__gallery-img')).toHaveLength(2)
    expect(document.querySelector('.article__video iframe')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'تشغيل الفيديو' }))
    expect(document.querySelector('.article__video iframe')).not.toBeNull()
  })

it('preserves gallery image order', () => {
    renderView(
      makeArticle({
        gallery: [
          'https://example.com/first.jpg',
          'https://example.com/second.jpg',
        ],
      }),
    )
    const images = document.querySelectorAll('img.article__gallery-img')
    const srcs = Array.from(images).map((img) => img.getAttribute('src'))
    expect(srcs).toEqual([
      'https://example.com/first.jpg',
      'https://example.com/second.jpg',
    ])
  })

  it('lazy-loads and async-decodes gallery images', () => {
    renderView(makeArticle({ gallery: ['https://example.com/g1.jpg'] }))
    const image = document.querySelector('img.article__gallery-img')
    expect(image).toHaveAttribute('loading', 'lazy')
    expect(image).toHaveAttribute('decoding', 'async')
  })

  it('keeps the above-the-fold cover eager for LCP', () => {
    renderView(makeArticle())
    const cover = document.querySelector('img.article__cover')
    expect(cover).not.toBeNull()
    expect(cover).not.toHaveAttribute('loading', 'lazy')
  })
})
