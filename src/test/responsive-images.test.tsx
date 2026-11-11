import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { coverPlaceholderUrl } from '../lib/coverPlaceholder'
import {
  CARD_IMAGE_SRCSET_WIDTHS,
  COVER_IMAGE_SRCSET_WIDTHS,
  buildImageSrcSet,
} from '../lib/responsiveImage'
import type { Article } from '../types'

vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: {
    storage: {
      from: (bucket: string) => ({
        getPublicUrl: (path: string) => ({
          data: {
            publicUrl: `https://cjkfpnblatwnuqfwabwm.supabase.co/storage/v1/object/public/${bucket}/${path}`,
          },
        }),
      }),
    },
  },
}))

const ORIGIN = 'https://cjkfpnblatwnuqfwabwm.supabase.co'
const TRANSFORMED =
  `${ORIGIN}/storage/v1/render/image/public/media/2026/01/cover.jpg` +
  '?width=640&resize=contain&format=webp&quality=70'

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
    slug: 'responsive-article',
    title: 'عنوان المقال',
    excerpt: 'ملخص',
    coverImage: TRANSFORMED,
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

function renderCard(article: Article, priority = false) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleCard article={article} variant="default" priority={priority} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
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

describe('buildImageSrcSet', () => {
  it('builds one candidate per ladder width, keeping the transform options', () => {
    const srcSet = buildImageSrcSet(TRANSFORMED, CARD_IMAGE_SRCSET_WIDTHS)

    expect(srcSet?.split(', ')).toHaveLength(4)
    expect(srcSet).toContain('width=320&resize=contain&format=webp&quality=70 320w')
    expect(srcSet).toContain('width=960&resize=contain&format=webp&quality=70 960w')
  })

  it('uses the cover ladder for article pages', () => {
    const srcSet = buildImageSrcSet(TRANSFORMED, COVER_IMAGE_SRCSET_WIDTHS)
    expect(srcSet).toContain('width=1200&resize=contain')
  })

  it('returns undefined for anything that is not a transformed derivative', () => {
    expect(buildImageSrcSet('https://example.com/cover.jpg', CARD_IMAGE_SRCSET_WIDTHS)).toBeUndefined()
    expect(buildImageSrcSet(coverPlaceholderUrl('seed'), CARD_IMAGE_SRCSET_WIDTHS)).toBeUndefined()
  })
})

describe('responsive listing cards', () => {
  it('ships a srcset, sizes and intrinsic dimensions, and stays lazy by default', () => {
    renderCard(makeArticle())
    const img = document.querySelector('img.article-card__image') as HTMLImageElement

    expect(img.getAttribute('srcset')).toContain('960w')
    expect(img.getAttribute('sizes')).toBe(
      '(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw',
    )
    expect(img.getAttribute('width')).toBe('640')
    expect(img.getAttribute('height')).toBe('360')
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(img.getAttribute('fetchpriority')).toBeNull()
  })

  it('makes the above-the-fold card an eager, high-priority LCP candidate', () => {
    renderCard(makeArticle(), true)
    const img = document.querySelector('img.article-card__image') as HTMLImageElement

    expect(img.getAttribute('loading')).toBe('eager')
    expect(img.getAttribute('fetchpriority')).toBe('high')
  })

  it('omits srcset for a placeholder cover', () => {
    renderCard(makeArticle({ coverImage: coverPlaceholderUrl('seed') }))
    const img = document.querySelector('img.article-card__image') as HTMLImageElement

    expect(img.getAttribute('srcset')).toBeNull()
    expect(img.getAttribute('sizes')).toBeNull()
    expect(img.getAttribute('width')).toBe('640')
  })
})

describe('article cover', () => {
  it('loads the main cover eagerly at high priority with a width ladder', () => {
    renderView(makeArticle())
    const cover = document.querySelector('img.article__cover') as HTMLImageElement

    expect(cover.getAttribute('src')).toContain('width=1200')
    expect(cover.getAttribute('srcset')).toContain('width=480')
    expect(cover.getAttribute('srcset')).toContain('width=1200')
    expect(cover.getAttribute('sizes')).toBe('(min-width: 60rem) 820px, 100vw')
    expect(cover.getAttribute('width')).toBe('1200')
    expect(cover.getAttribute('height')).toBe('675')
    expect(cover.getAttribute('loading')).toBe('eager')
    expect(cover.getAttribute('fetchpriority')).toBe('high')
  })

  it('drops the responsive attributes before falling back to the original object', () => {
    renderView(makeArticle())
    const cover = document.querySelector('img.article__cover') as HTMLImageElement

    fireEvent.error(cover)

    expect(cover.getAttribute('srcset')).toBeNull()
    expect(cover.getAttribute('sizes')).toBeNull()
    expect(cover.src).toBe(
      `${ORIGIN}/storage/v1/object/public/media/2026/01/cover.jpg`,
    )
  })
})
