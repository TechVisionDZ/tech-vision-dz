import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock the Supabase client so the listing query layer can be exercised without
// a real backend. The three listing functions call supabase.rpc(...) with the
// migration 0052 RPC names and the exactly matching params.
const { rpcMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}))

import {
  getPublishedArticlesByAuthor,
  getPublishedArticlesByCategory,
  getPublishedArticlesByTag,
} from '../lib/supabase/queries/articles'
import type { PublicArticle } from '../lib/supabase/types'

const CARD_DOC = {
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
    description: 'وصف التصنيف',
  },
  author: {
    id: 'auth-1',
    slug: 'amin',
    name: 'أمين',
    avatarUrl: 'cover.png',
  },
  tags: [{ id: 't1', slug: 'ai-ar', label: 'ذكاء اصطناعي' }],
  cover: {
    storagePath: 'covers/algiers.jpg',
    bucket: 'media',
    alt: 'صورة الغلاف',
  },
}

function rpcResult(data: unknown) {
  rpcMock.mockResolvedValue({ data, error: null })
}

describe('article listing cards (migration 0052 RPCs)', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('getPublishedArticlesByCategory calls the category RPC with slug and language', async () => {
    rpcResult([CARD_DOC])
    await getPublishedArticlesByCategory('ai-ar', 'ar')
    expect(rpcMock).toHaveBeenCalledWith('get_published_article_cards_by_category', {
      p_slug: 'ai-ar',
      p_lang: 'ar',
    })
  })

  it('getPublishedArticlesByAuthor calls the author RPC with slug and language', async () => {
    rpcResult([CARD_DOC])
    await getPublishedArticlesByAuthor('amin', 'ar')
    expect(rpcMock).toHaveBeenCalledWith('get_published_article_cards_by_author', {
      p_slug: 'amin',
      p_lang: 'ar',
    })
  })

  it('getPublishedArticlesByTag calls the tag RPC with slug and language', async () => {
    rpcResult([CARD_DOC])
    await getPublishedArticlesByTag('ai-ar', 'en')
    expect(rpcMock).toHaveBeenCalledWith('get_published_article_cards_by_tag', {
      p_slug: 'ai-ar',
      p_lang: 'en',
    })
  })

  it('maps a card document into the existing PublicArticle shape', async () => {
    rpcResult([CARD_DOC])
    const [article] = await getPublishedArticlesByCategory('ai-ar', 'ar')
    expect(article).toMatchObject({
      id: 'art-1',
      slug: 'algiers-ai-hub',
      title: 'عنوان المقال',
      excerpt: 'ملخص قصير',
      publishedAt: '2026-08-25T09:00:00Z',
      featured: true,
      readingTimeMinutes: 6,
      category: CARD_DOC.category,
      author: CARD_DOC.author,
      tags: CARD_DOC.tags,
      cover: CARD_DOC.cover,
    })
    // Cards never carry body / video / software / gallery payload.
    expect(article.body).toBeNull()
    expect(article.video).toBeNull()
    expect(article.software).toBeNull()
    expect(article.gallery).toEqual([])
    // View statistics are admin-only and are not part of the public payload.
    expect(article).not.toHaveProperty('viewsCount')
  })

  it('maps missing optional relations to null instead of crashing', async () => {
    const sparse = {
      ...CARD_DOC,
      slug: null,
      title: null,
      excerpt: null,
      category: null,
      author: null,
      tags: [],
      cover: null,
    }
    rpcResult([sparse])
    const [article] = await getPublishedArticlesByAuthor('amin', 'ar')
    expect(article.category).toBeNull()
    expect(article.author).toBeNull()
    expect(article.tags).toEqual([])
    expect(article.cover).toBeNull()
    expect(article.slug).toBe('')
    expect(article.title).toBe('')
  })

  it('preserves the RPC array order for multiple cards', async () => {
    const older = { ...CARD_DOC, id: 'art-2' }
    rpcResult([CARD_DOC, older])
    const articles = await getPublishedArticlesByTag('ai-ar', 'ar')
    expect(articles.map((a: PublicArticle) => a.id)).toEqual(['art-1', 'art-2'])
  })

  it('returns an empty array for an empty RPC result', async () => {
    rpcResult([])
    expect(await getPublishedArticlesByCategory('missing', 'ar')).toEqual([])
  })

  it('returns an empty array when the RPC yields no data and throws on error', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })
    expect(await getPublishedArticlesByTag('missing', 'ar')).toEqual([])

    rpcMock.mockResolvedValue({ data: null, error: new Error('boom') })
    await expect(getPublishedArticlesByCategory('missing', 'ar')).rejects.toThrow('boom')
  })
})