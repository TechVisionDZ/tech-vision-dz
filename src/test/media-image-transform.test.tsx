import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { coverPlaceholderUrl, onCoverImageError } from '../lib/coverPlaceholder'
import {
  CARD_IMAGE_WIDTH,
  COVER_IMAGE_WIDTH,
  buildTransformedImageUrl,
  isTransformableImagePath,
  resizeTransformedImageUrl,
  toOriginalObjectUrl,
} from '../lib/mediaUrl'
import type { Article } from '../types'

const ORIGIN = 'https://cjkfpnblatwnuqfwabwm.supabase.co'
const OBJECT = `${ORIGIN}/storage/v1/object/public/media/2026/01/cover.jpg`
const TRANSFORMED =
  `${ORIGIN}/storage/v1/render/image/public/media/2026/01/cover.jpg` +
  '?width=640&format=webp&quality=70'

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
    slug: 'transform-article',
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

function renderView(article: Article) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleView article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('transformable image detection', () => {
  it('accepts every raster extension the media bucket allows', () => {
    for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'avif', 'JPG', 'WebP']) {
      expect(isTransformableImagePath(`2026/01/photo.${ext}`)).toBe(true)
    }
  })

  it('rejects videos, downloads and unknown extensions', () => {
    for (const path of [
      '2026/01/clip.mp4',
      '2026/01/clip.webm',
      '2026/01/manual.pdf',
      '2026/01/bundle.zip',
      '2026/01/no-extension',
      '2026/01/archive.tar.gz',
      '',
      null,
      undefined,
    ]) {
      expect(isTransformableImagePath(path)).toBe(false)
    }
  })
})

describe('transform URL construction', () => {
  it('rewrites the object path to the render endpoint with fixed options', () => {
    expect(buildTransformedImageUrl(OBJECT, CARD_IMAGE_WIDTH)).toBe(TRANSFORMED)
  })

  it('emits the documented widths and quality', () => {
    expect(buildTransformedImageUrl(OBJECT, CARD_IMAGE_WIDTH)).toContain('width=640')
    expect(buildTransformedImageUrl(OBJECT, COVER_IMAGE_WIDTH)).toContain('width=1200')
    expect(buildTransformedImageUrl(OBJECT, CARD_IMAGE_WIDTH)).toContain('format=webp')
    expect(buildTransformedImageUrl(OBJECT, CARD_IMAGE_WIDTH)).toContain('quality=70')
    expect(CARD_IMAGE_WIDTH).toBe(640)
    expect(COVER_IMAGE_WIDTH).toBe(1200)
  })

  it('leaves videos and downloads on the original endpoint', () => {
    const video = `${ORIGIN}/storage/v1/object/public/media/2026/01/clip.mp4`
    const download = `${ORIGIN}/storage/v1/object/public/media/2026/01/manual.pdf`
    for (const url of [video, download]) {
      expect(buildTransformedImageUrl(url, CARD_IMAGE_WIDTH)).toBe(url)
    }
  })

  it('does not append options to a URL that already carries a query string', () => {
    const withQuery = `${OBJECT}?token=abc`
    expect(buildTransformedImageUrl(withQuery, CARD_IMAGE_WIDTH)).toBe(withQuery)
  })

  it('ignores invalid widths', () => {
    for (const width of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(buildTransformedImageUrl(OBJECT, width)).toBe(OBJECT)
    }
  })

  it('passes non-Supabase URLs straight through', () => {
    for (const url of [
      'https://example.com/cover.jpg',
      'https://img.youtube.com/vi/abc/hqdefault.jpg',
      'data:image/svg+xml,%3Csvg%2F%3E',
    ]) {
      expect(buildTransformedImageUrl(url, CARD_IMAGE_WIDTH)).toBe(url)
      expect(resizeTransformedImageUrl(url, COVER_IMAGE_WIDTH)).toBe(url)
      expect(toOriginalObjectUrl(url)).toBe(url)
    }
  })
})

describe('resize and original round-trip', () => {
  it('swaps only the width of a transformed URL', () => {
    const resized = resizeTransformedImageUrl(TRANSFORMED, COVER_IMAGE_WIDTH)
    expect(resized).toBe(
      `${ORIGIN}/storage/v1/render/image/public/media/2026/01/cover.jpg` +
        '?width=1200&format=webp&quality=70',
    )
  })

  it('recovers the original object URL exactly', () => {
    expect(toOriginalObjectUrl(TRANSFORMED)).toBe(OBJECT)
    expect(toOriginalObjectUrl(resizeTransformedImageUrl(TRANSFORMED, COVER_IMAGE_WIDTH))).toBe(
      OBJECT,
    )
  })
})

describe('cover image error fallback', () => {
  it('retries the untransformed original before using the placeholder', () => {
    renderView(makeArticle())
    const cover = document.querySelector('img.article__cover') as HTMLImageElement
    expect(cover.getAttribute('src')).toContain('width=1200')

    fireEvent.error(cover)
    expect(cover.src).toBe(OBJECT)

    fireEvent.error(cover)
    expect(cover.src).toBe(coverPlaceholderUrl('transform-article'))
  })

  it('falls straight to the placeholder for an untransformed source', () => {
    renderView(makeArticle({ coverImage: 'https://example.com/cover.jpg' }))
    const cover = document.querySelector('img.article__cover') as HTMLImageElement

    fireEvent.error(cover)
    expect(cover.src).toBe(coverPlaceholderUrl('transform-article'))
  })

  it('is idempotent and never loops', () => {
    const img = document.createElement('img')
    img.src = TRANSFORMED
    onCoverImageError({ currentTarget: img }, 'seed')
    expect(img.src).toBe(OBJECT)
    onCoverImageError({ currentTarget: img }, 'seed')
    expect(img.src).toBe(coverPlaceholderUrl('seed'))
    onCoverImageError({ currentTarget: img }, 'seed')
    expect(img.src).toBe(coverPlaceholderUrl('seed'))
  })
})

describe('article page image wiring', () => {
  it('requests the wide cover on the detail page', () => {
    renderView(makeArticle())
    const cover = document.querySelector('img.article__cover')
    expect(cover?.getAttribute('src')).toContain('width=1200')
    expect(cover?.getAttribute('src')).toContain('render/image/public')
  })

  it('keeps the LCP cover eager', () => {
    renderView(makeArticle())
    const cover = document.querySelector('img.article__cover')
    expect(cover).not.toHaveAttribute('loading', 'lazy')
  })

  it('leaves gallery thumbnails at card width and lazy', () => {
    renderView(makeArticle({ gallery: [TRANSFORMED] }))
    const image = document.querySelector('img.article__gallery-img')
    expect(image?.getAttribute('src')).toBe(TRANSFORMED)
    expect(image).toHaveAttribute('loading', 'lazy')
    expect(image).toHaveAttribute('decoding', 'async')
  })

  it('never transforms an uploaded video source', () => {
    renderView(
      makeArticle({
        video: { kind: 'upload', storagePath: '2026/01/clip.mp4', bucket: 'media' },
      }),
    )
    const video = document.querySelector('video') as HTMLVideoElement
    expect(video?.getAttribute('src')).toBe(
      `${ORIGIN}/storage/v1/object/public/media/2026/01/clip.mp4`,
    )
  })
})

describe('OG metadata must never use the transform endpoint', () => {
  it('resolves the runtime og:image back to the original object URL', async () => {
    const { toOriginalObjectUrl: unwrap } = await import('../lib/mediaUrl')
    // Mirrors the exact expression ArticlePage.tsx feeds to og:image / JSON-LD.
    const ogImage = /^https?:\/\//i.test(TRANSFORMED) ? unwrap(TRANSFORMED) : undefined
    expect(ogImage).toBe(OBJECT)
    expect(ogImage).not.toContain('render/image')
    expect(ogImage).not.toContain('?')
  })

  it('keeps a placeholder cover out of og:image entirely', () => {
    const placeholder = coverPlaceholderUrl('x')
    expect(/^https?:\/\//i.test(placeholder)).toBe(false)
  })
})

describe('getPublicImageUrl gating', () => {
  it('transforms raster objects and preserves video/download URLs', async () => {
    vi.resetModules()
    vi.doMock('../lib/supabase/client', () => ({
      supabase: {
        storage: {
          from: (bucket: string) => ({
            getPublicUrl: (path: string) => ({
              data: { publicUrl: `${ORIGIN}/storage/v1/object/public/${bucket}/${path}` },
            }),
          }),
        },
      },
    }))
    const { getPublicImageUrl, getPublicMediaUrl } = await import('../lib/supabase/storage')

    expect(getPublicImageUrl('media', '2026/01/photo.jpg')).toBe(
      `${ORIGIN}/storage/v1/render/image/public/media/2026/01/photo.jpg` +
        '?width=640&format=webp&quality=70',
    )
    expect(getPublicImageUrl('media', '2026/01/photo.jpg', 1200)).toContain('width=1200')
    expect(getPublicImageUrl('media', '2026/01/clip.mp4')).toBe(
      getPublicMediaUrl('media', '2026/01/clip.mp4'),
    )
    expect(getPublicImageUrl('media', '2026/01/manual.pdf')).toBe(
      getPublicMediaUrl('media', '2026/01/manual.pdf'),
    )
    expect(getPublicImageUrl(null, null)).toBeNull()
    expect(getPublicImageUrl('media', null)).toBeNull()

    vi.doUnmock('../lib/supabase/client')
    vi.resetModules()
  })
})