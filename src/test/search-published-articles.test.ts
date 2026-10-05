import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock the Supabase client so the search query layer can be exercised without a
// real backend: searchPublishedArticles must call the 0069 RPC with the trimmed
// query and a server-side limit/offset window instead of reading the corpus.
const { rpcMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}))

import { searchPublishedArticles } from '../lib/supabase/queries/articles'

const SEARCH_CARD_DOC = {
  id: 'art-1',
  slug: 'algiers-ai-hub',
  title: 'عنوان المقال',
  excerpt: 'ملخص قصير',
  publishedAt: '2026-08-25T09:00:00Z',
  featured: true,
  readingTimeMinutes: 6,
  category: {
    id: 'cat-1',
    slug: 'ai-ar',
    name: 'الذكاء الاصطناعي',
    description: null,
  },
  author: {
    id: 'auth-1',
    slug: 'amin',
    name: 'أمين',
    avatarUrl: 'cover.png',
  },
  cover: {
    storagePath: 'covers/algiers.jpg',
    bucket: 'media',
    alt: 'صورة الغلاف',
  },
  video: { kind: 'embed', url: 'https://www.youtube.com/watch?v=abc' },
}

function rpcResult(data: unknown) {
  rpcMock.mockResolvedValue({ data, error: null })
}

describe('searchPublishedArticles (migration 0069 RPC)', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('requests page 1 as a limit/offset window, not the whole corpus', async () => {
    rpcResult({ items: [SEARCH_CARD_DOC], total: 1 })
    await searchPublishedArticles('ذكاء', 'ar', 1, 12)
    expect(rpcMock).toHaveBeenCalledTimes(1)
    expect(rpcMock).toHaveBeenCalledWith('search_published_articles', {
      p_query: 'ذكاء',
      p_lang: 'ar',
      p_limit: 12,
      p_offset: 0,
    })
  })

  it('translates a 1-based page into the matching offset', async () => {
    rpcResult({ items: [], total: 96 })
    await searchPublishedArticles('a', 'arq', 3, 12)
    expect(rpcMock).toHaveBeenCalledWith('search_published_articles', {
      p_query: 'a',
      p_lang: 'arq',
      p_limit: 12,
      p_offset: 24,
    })
  })

  it('clamps out-of-range page and page-size arguments before the request', async () => {
    // A 0/negative page or size must not produce a negative offset.
    rpcResult({ items: [], total: 0 })
    await searchPublishedArticles('a', 'ar', 0, 0)
    expect(rpcMock).toHaveBeenCalledWith('search_published_articles', {
      p_query: 'a',
      p_lang: 'ar',
      p_limit: 1,
      p_offset: 0,
    })

    rpcResult({ items: [], total: 0 })
    await searchPublishedArticles('a', 'ar', -3, -7)
    expect(rpcMock).toHaveBeenLastCalledWith('search_published_articles', {
      p_query: 'a',
      p_lang: 'ar',
      p_limit: 1,
      p_offset: 0,
    })
  })

  it('returns the exact total alongside the requested page of cards', async () => {
    rpcResult({ items: [SEARCH_CARD_DOC], total: 96 })
    const result = await searchPublishedArticles('a', 'ar', 5, 12)
    expect(result.total).toBe(96)
    expect(result.items).toHaveLength(1)
  })

  it('maps the search card document into the shared PublicArticle shape', async () => {
    rpcResult({ items: [SEARCH_CARD_DOC], total: 1 })
    const { items } = await searchPublishedArticles('ذكاء', 'ar', 1, 12)
    expect(items[0]).toMatchObject({
      id: 'art-1',
      slug: 'algiers-ai-hub',
      title: 'عنوان المقال',
      excerpt: 'ملخص قصير',
      publishedAt: '2026-08-25T09:00:00Z',
      featured: true,
      readingTimeMinutes: 6,
      category: SEARCH_CARD_DOC.category,
      author: SEARCH_CARD_DOC.author,
      cover: SEARCH_CARD_DOC.cover,
    })
    // Search matches on tags but never renders them, so they are not fetched.
    expect(items[0].tags).toEqual([])
    // The card still needs the video badge and the cover image.
    expect(items[0].video).toEqual({
      kind: 'embed',
      url: 'https://www.youtube.com/watch?v=abc',
    })
    // Nothing else is part of a search card.
    expect(items[0].body).toBeNull()
    expect(items[0].software).toBeNull()
    expect(items[0].gallery).toEqual([])
    expect(items[0]).not.toHaveProperty('viewsCount')
  })

  it('maps an uploaded video reference from the card document', async () => {
    rpcResult({
      items: [
        {
          ...SEARCH_CARD_DOC,
          video: {
            kind: 'upload',
            storagePath: 'video/clip.mp4',
            bucket: 'media',
          },
        },
      ],
      total: 1,
    })
    const { items } = await searchPublishedArticles('a', 'ar', 1, 12)
    expect(items[0].video).toEqual({
      kind: 'upload',
      storagePath: 'video/clip.mp4',
      bucket: 'media',
    })
  })

  it('tolerates a payload without items or total', async () => {
    rpcResult({})
    const result = await searchPublishedArticles('a', 'ar', 1, 12)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)

    rpcResult(null)
    const empty = await searchPublishedArticles('a', 'ar', 1, 12)
    expect(empty.items).toEqual([])
    expect(empty.total).toBe(0)
  })

  it('throws on an RPC error', async () => {
    rpcMock.mockResolvedValue({ data: null, error: new Error('boom') })
    await expect(searchPublishedArticles('a', 'ar', 1, 12)).rejects.toThrow('boom')
  })
})
