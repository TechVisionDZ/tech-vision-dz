import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { coverPlaceholderUrl } from '../lib/coverPlaceholder'
import {
  isGeneratedCover,
  safeThumbnailUrl,
  videoThumbnailSources,
  youtubeEmbedVideoId,
  youtubeThumbnailUrls,
} from '../lib/videoThumbnail'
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

const YT_WATCH = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
const COVER = 'https://cjkfpnblatwnuqfwabwm.supabase.co/storage/v1/object/public/media/cover.jpg'
const NO_COVER = coverPlaceholderUrl('video-article')

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    slug: 'video-article',
    title: 'عنوان المقال',
    excerpt: 'ملخص',
    coverImage: COVER,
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

function cardImage(container: HTMLElement): HTMLImageElement {
  return container.querySelector('img.article-card__image') as HTMLImageElement
}

describe('YouTube thumbnail generation', () => {
  it('builds the official still URLs from a validated id, best quality first', () => {
    const urls = youtubeThumbnailUrls('dQw4w9WgXcQ')

    expect(urls).toHaveLength(4)
    expect(urls[0]).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg')
    expect(urls).toContain('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg')
    expect(urls[3]).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg')
  })

  it('rejects ids that are not a valid YouTube id', () => {
    expect(youtubeThumbnailUrls('')).toEqual([])
    expect(youtubeThumbnailUrls('bad id!')).toEqual([])
    expect(youtubeThumbnailUrls('<script>')).toEqual([])
  })

  it('resolves watch, short, shorts and embed URLs to the same id', () => {
    expect(youtubeEmbedVideoId(YT_WATCH)).toBe('dQw4w9WgXcQ')
    expect(youtubeEmbedVideoId('https://youtu.be/dQw4w9WgXcQ?t=42')).toBe('dQw4w9WgXcQ')
    expect(youtubeEmbedVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    )
    expect(youtubeEmbedVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    )
  })
})

describe('invalid video URLs', () => {
  it('never derives a provider still from a non-YouTube or non-https URL', () => {
    expect(youtubeEmbedVideoId('https://vimeo.com/123456')).toBeNull()
    expect(youtubeEmbedVideoId('http://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(youtubeEmbedVideoId('javascript:alert(1)')).toBeNull()
    expect(youtubeEmbedVideoId('not a url')).toBeNull()
    expect(youtubeEmbedVideoId('https://www.youtube.com/watch?v=<bad>')).toBeNull()
  })

  it('still renders a real article preview for an unsupported provider', () => {
    const { container } = renderCard(
      makeArticle({
        video: { kind: 'embed', url: 'https://vimeo.com/123456' },
      }),
    )

    expect(cardImage(container).getAttribute('src')).toBe(COVER)
    expect(container.querySelector('.article-card__play-icon')).not.toBeNull()
  })
})

describe('thumbnail priority', () => {
  it('prefers an explicit metadata thumbnail over the cover and the provider', () => {
    const sources = videoThumbnailSources(
      makeArticle({
        video: {
          kind: 'embed',
          url: YT_WATCH,
          thumbnail: 'https://cjkfpnblatwnuqfwabwm.supabase.co/storage/v1/object/public/media/poster.jpg',
        },
      }),
    )

    expect(sources[0]).toBe(
      'https://cjkfpnblatwnuqfwabwm.supabase.co/storage/v1/object/public/media/poster.jpg',
    )
    expect(sources[1]).toBe(COVER)
    expect(sources[2]).toContain('img.youtube.com')
  })

  it('keeps a valid editorial cover ahead of the provider still', () => {
    const sources = videoThumbnailSources(
      makeArticle({ video: { kind: 'embed', url: YT_WATCH } }),
    )

    expect(sources[0]).toBe(COVER)
    expect(sources[1]).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg')
  })

  it('falls back to the provider still when the article has no cover', () => {
    const sources = videoThumbnailSources(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'embed', url: YT_WATCH },
      }),
    )

    expect(sources[0]).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg')
    expect(sources.at(-1)?.startsWith('data:image/svg+xml')).toBe(true)
  })

  it('uses the local poster when neither a cover nor a provider still exists', () => {
    const sources = videoThumbnailSources(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'embed', url: 'https://www.facebook.com/techvisiondz/posts/123456789' },
      }),
    )

    expect(sources).toHaveLength(1)
    expect(sources[0].startsWith('data:image/svg+xml')).toBe(true)
  })
})

describe('thumbnail URL validation', () => {
  it('accepts only absolute credential-free https URLs', () => {
    expect(safeThumbnailUrl('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg')).toBe(
      'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    )
    expect(safeThumbnailUrl('http://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg')).toBeNull()
    expect(safeThumbnailUrl('javascript:alert(1)')).toBeNull()
    expect(safeThumbnailUrl('data:image/svg+xml,<svg/>')).toBeNull()
    expect(safeThumbnailUrl('//img.youtube.com/vi/x/hqdefault.jpg')).toBeNull()
    expect(safeThumbnailUrl('https://user:pass@img.youtube.com/x.jpg')).toBeNull()
    expect(safeThumbnailUrl(null)).toBeNull()
  })

  it('treats the generated SVG cover as "no cover"', () => {
    expect(isGeneratedCover(NO_COVER)).toBe(true)
    expect(isGeneratedCover('')).toBe(true)
    expect(isGeneratedCover(COVER)).toBe(false)
  })
})

describe('video card rendering', () => {
  it('shows the provider still for a YouTube embed without a cover', () => {
    const { container } = renderCard(
      makeArticle({ coverImage: NO_COVER, video: { kind: 'embed', url: YT_WATCH } }),
    )

    expect(cardImage(container).getAttribute('src')).toBe(
      'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
    )
  })

  it('walks the quality ladder on load errors and ends on the local poster', () => {
    const { container } = renderCard(
      makeArticle({ coverImage: NO_COVER, video: { kind: 'embed', url: YT_WATCH } }),
    )
    const img = cardImage(container)

    fireEvent.error(img)
    expect(img.getAttribute('src')).toContain('sddefault.jpg')
    fireEvent.error(img)
    expect(img.getAttribute('src')).toContain('hqdefault.jpg')
    fireEvent.error(img)
    expect(img.getAttribute('src')).toContain('mqdefault.jpg')
    fireEvent.error(img)

    const src = img.getAttribute('src') ?? ''
    expect(src.startsWith('data:image/svg+xml')).toBe(true)
    const poster = decodeURIComponent(src)
    // A branded gradient poster with a play mark, never a black rectangle.
    expect(poster).toContain('#1d4ed8')
    expect(poster).toContain('#4f46e5')
    expect(poster).not.toContain("fill='#000000'")
  })

  it('renders the branded poster for an uploaded video with no cover', () => {
    const { container } = renderCard(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'upload', bucket: 'media', storagePath: 'video/clip.mp4' },
      }),
    )

    const src = cardImage(container).getAttribute('src') ?? ''
    expect(src.startsWith('data:image/svg+xml')).toBe(true)
    expect(decodeURIComponent(src)).toContain('#4f46e5')
  })

  it('keeps a real cover for an uploaded video', () => {
    const { container } = renderCard(
      makeArticle({
        video: { kind: 'upload', bucket: 'media', storagePath: 'video/clip.mp4' },
      }),
    )

    expect(cardImage(container).getAttribute('src')).toBe(COVER)
  })

  it('shows the play badge and video indicator only for video articles', () => {
    const video = renderCard(
      makeArticle({ video: { kind: 'embed', url: YT_WATCH } }),
    )
    expect(video.container.querySelector('.article-card__play-icon')).not.toBeNull()
    expect(video.container.querySelector('.article-card__play-badge')).not.toBeNull()
    expect(
      video.container.querySelector('.article-card__video-indicator'),
    ).not.toBeNull()
    expect(
      video.container.querySelector('.article-card__play-icon')?.getAttribute('aria-hidden'),
    ).toBe('true')

    const plain = renderCard(makeArticle())
    expect(plain.container.querySelector('.article-card__play-icon')).toBeNull()
    expect(plain.container.querySelector('.article-card__video-indicator')).toBeNull()
  })

  it('is lazy by default and eager on the priority card', () => {
    const lazy = renderCard(makeArticle({ video: { kind: 'embed', url: YT_WATCH } }))
    expect(cardImage(lazy.container)).toHaveAttribute('loading', 'lazy')
    lazy.unmount()

    const eager = render(
      <MemoryRouter>
        <AuthContext.Provider value={NO_AUTH}>
          <ArticleCard
            article={makeArticle({ video: { kind: 'embed', url: YT_WATCH } })}
            priority
          />
        </AuthContext.Provider>
      </MemoryRouter>,
    )
    expect(cardImage(eager.container)).toHaveAttribute('loading', 'eager')
  })

  it('never mounts an iframe, video or autoplay element in a feed card', () => {
    const { container } = renderCard(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'embed', url: YT_WATCH },
      }),
    )

    expect(container.querySelector('iframe')).toBeNull()
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelector('audio')).toBeNull()
    expect(container.innerHTML).not.toContain('autoplay')
    expect(container.innerHTML).not.toContain('youtube.com/embed')
  })

  it('keeps the whole card linking to the article', () => {
    renderCard(makeArticle({ video: { kind: 'embed', url: YT_WATCH } }))

    const mediaLink = screen.getAllByRole('link')[0]
    expect(mediaLink.getAttribute('href')).toBe('/article/video-article/')
  })
})
