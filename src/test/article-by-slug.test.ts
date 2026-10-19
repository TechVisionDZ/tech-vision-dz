import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock the Supabase client so the article-by-slug query layer can be exercised
// without a real backend. The query calls supabase.rpc(...) for the document
// and supabase.from('article_media') for the gallery rows.
const { rpcMock, fromMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
    from: (...args: unknown[]) => fromMock(...args),
  },
}))

import { getPublishedArticleBySlug } from '../lib/supabase/queries/articles'
import type { PublicArticle } from '../lib/supabase/types'

const DOC = {
  id: 'art-1',
  featured: true,
  published_at: '2026-08-25T09:00:00Z',
  reading_time_minutes: 6,
  affiliate_link_id: null,
  download_link: null,
  translation: {
    language_code: 'ar',
    title: 'عنوان المقال',
    slug: 'my-article',
    excerpt: 'ملخص قصير',
    body: 'فقرة أولى\nفقرة ثانية',
  },
  author: {
    id: 'auth-1',
    slug: 'amin',
    avatar_url: 'avatar.png',
    name: 'أمين',
    bio: 'كاتب',
  },
  category: {
    slug: 'ai-ar',
    name: 'الذكاء الاصطناعي',
    description: 'وصف التصنيف',
  },
  tags: [{ slug: 'ai-ar', label: 'ذكاء اصطناعي' }],
  cover: {
    storage_path: 'covers/algiers.jpg',
    bucket: 'media',
    alt: 'صورة الغلاف',
  },
  video: null,
  software: null,
  download: null,
}

// Builds a chainable mock for supabase.from('article_media').select(...)...
function mockGalleryQuery(rows: unknown[]) {
  const chain: Record<string, unknown> = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    order: vi.fn(() => chain),
  }
  Object.assign(chain, {
    then: (resolve: (value: { data: unknown; error: unknown }) => void) => {
      resolve({ data: rows, error: null })
    },
  })
  fromMock.mockReturnValue(chain)
}

describe('mapRpcArticle (article by slug)', () => {
  beforeEach(() => {
    rpcMock.mockReset()
    fromMock.mockReset()
  })

  it('preserves author.id and author.slug from the RPC document', async () => {
    rpcMock.mockResolvedValue({ data: DOC, error: null })
    mockGalleryQuery([])
    const article = (await getPublishedArticleBySlug('my-article', 'ar')) as
      | PublicArticle
      | null

    expect(article).not.toBeNull()
    expect(article?.author?.id).toBe('auth-1')
    expect(article?.author?.slug).toBe('amin')
    expect(article?.author?.name).toBe('أمين')
  })

  it('falls back to empty strings when author id and slug are missing', async () => {
    const doc = {
      ...DOC,
      author: { ...DOC.author, id: null, slug: null },
    }
    rpcMock.mockResolvedValue({ data: doc, error: null })
    mockGalleryQuery([])
    const article = (await getPublishedArticleBySlug('my-article', 'ar')) as
      | PublicArticle
      | null

    expect(article?.author?.id).toBe('')
    expect(article?.author?.slug).toBe('')
  })

  it('maps a null author to null', async () => {
    rpcMock.mockResolvedValue({ data: { ...DOC, author: null }, error: null })
    mockGalleryQuery([])
    const article = (await getPublishedArticleBySlug('my-article', 'ar')) as
      | PublicArticle
      | null

    expect(article?.author).toBeNull()
  })

  it('returns null when the RPC yields no data', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })
    const article = await getPublishedArticleBySlug('missing', 'ar')
    expect(article).toBeNull()
  })

  it('never carries view statistics into the public article shape', async () => {
    rpcMock.mockResolvedValue({ data: DOC, error: null })
    mockGalleryQuery([])
    const article = await getPublishedArticleBySlug('my-article', 'ar')
    expect(article).not.toHaveProperty('viewsCount')
  })

  it('carries the per-translation SEO fields through mapRpcArticle', async () => {
    rpcMock.mockResolvedValue({
      data: {
        ...DOC,
        translation: {
          ...DOC.translation,
          seo_title: 'عنوان SEO المحسّن',
          meta_description: 'وصف SEO مخصّص للمقال',
        },
      },
      error: null,
    })
    mockGalleryQuery([])
    const article = await getPublishedArticleBySlug('my-article', 'ar')

    expect(article?.seoTitle).toBe('عنوان SEO المحسّن')
    expect(article?.metaDescription).toBe('وصف SEO مخصّص للمقال')
  })

  it('defaults the SEO fields to null when the RPC document omits them', async () => {
    // DOC.translation carries no seo_title / meta_description keys at all, so
    // the mapper must normalize the miss instead of leaking `undefined`.
    rpcMock.mockResolvedValue({ data: DOC, error: null })
    mockGalleryQuery([])
    const article = await getPublishedArticleBySlug('my-article', 'ar')

    expect(article?.seoTitle).toBeNull()
    expect(article?.metaDescription).toBeNull()
  })
})