import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { coverPlaceholderUrl } from '../lib/coverPlaceholder'
import { extractedVideoPoster } from '../lib/videoPosterManifest'
import { videoThumbnailSources } from '../lib/videoThumbnail'
import generated from '../lib/video-thumbnails.generated.json'
import type { Article } from '../types'

vi.mock('../lib/supabase/storage', () => ({
  getPublicMediaUrl: (bucket: string, path: string) =>
    `https://example.supabase.co/storage/v1/object/public/${bucket}/${path}`,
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

const posters: Record<string, string> = (
  generated as { posters?: Record<string, string> }
).posters ?? {}

const REAL_STORAGE_PATH = Object.keys(posters)[0] ?? ''
const REAL_POSTER = posters[REAL_STORAGE_PATH] ?? ''
const COVER = 'https://example.supabase.co/storage/v1/object/public/media/cover.jpg'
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

describe('generated MP4 poster manifest', () => {
  it('maps every published video object to an existing local JPEG', () => {
    const entries = Object.entries(posters)

    expect(entries.length).toBeGreaterThan(0)
    for (const [storagePath, posterUrl] of entries) {
      expect(storagePath).toMatch(/\.(mp4|webm)$/i)
      expect(posterUrl).toMatch(/^\/media\/video-thumbnails\/[A-Za-z0-9._-]+\.jpg$/)

      const file = resolve(process.cwd(), 'public', posterUrl.replace(/^\//, ''))
      expect(existsSync(file)).toBe(true)

      const bytes = statSync(file).size
      // A real 640x360 frame is never a placeholder-sized blank.
      expect(bytes).toBeGreaterThan(3000)
      expect(bytes).toBeLessThan(300 * 1024)

      const header = readFileSync(file).subarray(0, 2)
      expect([...header]).toEqual([0xff, 0xd8]) // JPEG SOI
    }
  })

  it('never points two videos at the same poster file', () => {
    const files = Object.values(posters)

    expect(new Set(files).size).toBe(files.length)
  })

  it('resolves a poster for a real storage path and nothing for unknown input', () => {
    expect(extractedVideoPoster(REAL_STORAGE_PATH)).toBe(REAL_POSTER)
    expect(extractedVideoPoster('video/missing/clip.mp4')).toBeNull()
    expect(extractedVideoPoster('')).toBeNull()
    expect(extractedVideoPoster(null)).toBeNull()
  })
})

describe('extracted frame priority in the card', () => {
  it('shows the real MP4 frame for a video without a cover', () => {
    const sources = videoThumbnailSources(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'upload', bucket: 'media', storagePath: REAL_STORAGE_PATH },
      }),
    )

    expect(sources[0]).toBe(REAL_POSTER)
    expect(sources[0].startsWith('data:image/svg+xml')).toBe(false)

    const { container } = renderCard(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'upload', bucket: 'media', storagePath: REAL_STORAGE_PATH },
      }),
    )
    expect(cardImage(container).getAttribute('src')).toBe(REAL_POSTER)
  })

  it('keeps an editorial cover ahead of the extracted frame', () => {
    const sources = videoThumbnailSources(
      makeArticle({
        video: { kind: 'upload', bucket: 'media', storagePath: REAL_STORAGE_PATH },
      }),
    )

    expect(sources[0]).toBe(COVER)
    expect(sources[1]).toBe(REAL_POSTER)
  })

  it('lets an explicit metadata thumbnail outrank both', () => {
    const explicit = 'https://example.supabase.co/storage/v1/object/public/media/poster.jpg'
    const sources = videoThumbnailSources(
      makeArticle({
        video: {
          kind: 'upload',
          bucket: 'media',
          storagePath: REAL_STORAGE_PATH,
          thumbnail: explicit,
        },
      }),
    )

    expect(sources[0]).toBe(explicit)
    expect(sources[1]).toBe(COVER)
    expect(sources[2]).toBe(REAL_POSTER)
  })

  it('falls back to the local poster when the extracted frame fails to load', () => {
    const { container } = renderCard(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'upload', bucket: 'media', storagePath: REAL_STORAGE_PATH },
      }),
    )
    const img = cardImage(container)
    expect(img.getAttribute('src')).toBe(REAL_POSTER)

    fireEvent.error(img)

    const src = img.getAttribute('src') ?? ''
    expect(src.startsWith('data:image/svg+xml')).toBe(true)
    expect(decodeURIComponent(src)).toContain('#4f46e5')
  })

  it('renders the decorative play badge over the extracted frame', () => {
    const { container } = renderCard(
      makeArticle({
        coverImage: NO_COVER,
        video: { kind: 'upload', bucket: 'media', storagePath: REAL_STORAGE_PATH },
      }),
    )

    expect(container.querySelector('.article-card__play-badge')).not.toBeNull()
    expect(container.querySelector('iframe')).toBeNull()
    expect(container.querySelector('video')).toBeNull()
  })
})
