import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock the Supabase client so the Phase 4 listing query layer can be exercised
// without a real backend. The three new functions must call the 0070 RPC names
// with a server-side limit/offset window, while the three pre-existing listing
// functions keep calling their 0052/0068 RPCs unchanged.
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
  getPublishedArticlesByAuthorPage,
  getPublishedArticlesByCategory,
  getPublishedArticlesByCategoryPage,
  getPublishedArticlesByTag,
  getPublishedArticlesByTagPage,
} from '../lib/supabase/queries/articles'

// The 0070 payload: card fields without `tags` and without `video`.
const PAGED_CARD_DOC = {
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
  cover: {
    storagePath: 'covers/algiers.jpg',
    bucket: 'media',
    alt: 'صورة الغلاف',
  },
}

function rpcResult(data: unknown) {
  rpcMock.mockResolvedValue({ data, error: null })
}

describe('paginated article listing cards (migration 0070 RPCs)', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('getPublishedArticlesByCategoryPage calls the category page RPC with slug, language and window', async () => {
    rpcResult({ items: [PAGED_CARD_DOC], total: 1 })
    await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 1, 12)
    expect(rpcMock).toHaveBeenCalledTimes(1)
    expect(rpcMock).toHaveBeenCalledWith(
      'get_published_article_cards_page_by_category',
      { p_slug: 'ai-ar', p_lang: 'arq', p_limit: 12, p_offset: 0 },
    )
  })

  it('getPublishedArticlesByAuthorPage calls the author page RPC', async () => {
    rpcResult({ items: [PAGED_CARD_DOC], total: 1 })
    await getPublishedArticlesByAuthorPage('amin', 'arq', 1, 12)
    expect(rpcMock).toHaveBeenCalledWith(
      'get_published_article_cards_page_by_author',
      { p_slug: 'amin', p_lang: 'arq', p_limit: 12, p_offset: 0 },
    )
  })

  it('getPublishedArticlesByTagPage calls the tag page RPC', async () => {
    rpcResult({ items: [PAGED_CARD_DOC], total: 1 })
    await getPublishedArticlesByTagPage('ai-ar', 'arq', 1, 12)
    expect(rpcMock).toHaveBeenCalledWith(
      'get_published_article_cards_page_by_tag',
      { p_slug: 'ai-ar', p_lang: 'arq', p_limit: 12, p_offset: 0 },
    )
  })

  it('translates a 1-based page into the matching offset on page 2', async () => {
    rpcResult({ items: [], total: 30 })
    await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 2, 12)
    expect(rpcMock).toHaveBeenCalledWith(
      'get_published_article_cards_page_by_category',
      { p_slug: 'ai-ar', p_lang: 'arq', p_limit: 12, p_offset: 12 },
    )
  })

  it('translates a later page into the matching offset', async () => {
    rpcResult({ items: [], total: 300 })
    await getPublishedArticlesByTagPage('ai-ar', 'arq', 4, 12)
    expect(rpcMock).toHaveBeenCalledWith(
      'get_published_article_cards_page_by_tag',
      { p_slug: 'ai-ar', p_lang: 'arq', p_limit: 12, p_offset: 36 },
    )
  })

  it('forwards an explicit non-default language', async () => {
    rpcResult({ items: [], total: 0 })
    await getPublishedArticlesByAuthorPage('amin', 'fr', 1, 12)
    expect(rpcMock).toHaveBeenCalledWith(
      'get_published_article_cards_page_by_author',
      { p_slug: 'amin', p_lang: 'fr', p_limit: 12, p_offset: 0 },
    )
  })

  it('clamps out-of-range page and page-size arguments before the request', async () => {
    rpcResult({ items: [], total: 0 })
    await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 0, 0)
    expect(rpcMock).toHaveBeenCalledWith(
      'get_published_article_cards_page_by_category',
      { p_slug: 'ai-ar', p_lang: 'arq', p_limit: 1, p_offset: 0 },
    )

    rpcResult({ items: [], total: 0 })
    await getPublishedArticlesByCategoryPage('ai-ar', 'arq', -5, -7)
    expect(rpcMock).toHaveBeenLastCalledWith(
      'get_published_article_cards_page_by_category',
      { p_slug: 'ai-ar', p_lang: 'arq', p_limit: 1, p_offset: 0 },
    )
  })

  it('returns { items, total } with the exact server match count', async () => {
    rpcResult({ items: [PAGED_CARD_DOC], total: 96 })
    const result = await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 5, 12)
    expect(result.total).toBe(96)
    expect(result.items).toHaveLength(1)
  })

  it('keeps the total when the requested page is empty (out-of-range offset)', async () => {
    rpcResult({ items: [], total: 30 })
    const result = await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 99, 12)
    expect(result.items).toEqual([])
    expect(result.total).toBe(30)
  })

  it('maps the card document into the shared PublicArticle shape', async () => {
    rpcResult({ items: [PAGED_CARD_DOC], total: 1 })
    const { items } = await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 1, 12)
    expect(items[0]).toMatchObject({
      id: 'art-1',
      slug: 'algiers-ai-hub',
      title: 'عنوان المقال',
      excerpt: 'ملخص قصير',
      publishedAt: '2026-08-25T09:00:00Z',
      featured: true,
      readingTimeMinutes: 6,
      category: PAGED_CARD_DOC.category,
      author: PAGED_CARD_DOC.author,
      cover: PAGED_CARD_DOC.cover,
    })
    expect(items[0].body).toBeNull()
    expect(items[0]).not.toHaveProperty('viewsCount')
  })

  it('maps a payload with absent tags and video without breaking', async () => {
    // 0070 deliberately omits both keys; mapRpcArticleCards must tolerate it.
    rpcResult({ items: [PAGED_CARD_DOC], total: 1 })
    const { items } = await getPublishedArticlesByTagPage('ai-ar', 'arq', 1, 12)
    expect(items[0].tags).toEqual([])
    expect(items[0].video).toBeNull()
    expect(items[0].gallery).toEqual([])
    expect(items[0].software).toBeNull()
    // Cover still present, so the card renders its image.
    expect(items[0].cover).toEqual(PAGED_CARD_DOC.cover)
  })

  it('preserves the RPC item order within the page', async () => {
    const older = { ...PAGED_CARD_DOC, id: 'art-2', title: 'أقدم' }
    rpcResult({ items: [PAGED_CARD_DOC, older], total: 2 })
    const result = await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 1, 12)
    expect(result.items.map((a) => a.id)).toEqual(['art-1', 'art-2'])
  })

  it('tolerates a payload without items or total', async () => {
    rpcResult({})
    const missing = await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 1, 12)
    expect(missing.items).toEqual([])
    expect(missing.total).toBe(0)

    rpcResult(null)
    const nullPayload = await getPublishedArticlesByCategoryPage(
      'ai-ar',
      'arq',
      1,
      12,
    )
    expect(nullPayload.items).toEqual([])
    expect(nullPayload.total).toBe(0)
  })

  it('falls back to the page length when total is absent', async () => {
    rpcResult({ items: [PAGED_CARD_DOC] })
    const result = await getPublishedArticlesByCategoryPage('ai-ar', 'arq', 1, 12)
    expect(result.total).toBe(1)
  })

  it('throws on an RPC error', async () => {
    rpcMock.mockResolvedValue({ data: null, error: new Error('boom') })
    await expect(
      getPublishedArticlesByCategoryPage('ai-ar', 'arq', 1, 12),
    ).rejects.toThrow('boom')
    await expect(
      getPublishedArticlesByAuthorPage('amin', 'arq', 1, 12),
    ).rejects.toThrow('boom')
    await expect(
      getPublishedArticlesByTagPage('ai-ar', 'arq', 1, 12),
    ).rejects.toThrow('boom')
  })

  it('leaves the pre-existing listing functions on their original RPCs', async () => {
    rpcResult([PAGED_CARD_DOC])
    await getPublishedArticlesByCategory('ai-ar', 'arq')
    expect(rpcMock).toHaveBeenLastCalledWith(
      'get_published_article_cards_by_category',
      { p_slug: 'ai-ar', p_lang: 'arq' },
    )

    rpcResult([PAGED_CARD_DOC])
    await getPublishedArticlesByAuthor('amin', 'arq')
    expect(rpcMock).toHaveBeenLastCalledWith(
      'get_published_article_cards_by_author',
      { p_slug: 'amin', p_lang: 'arq' },
    )

    rpcResult([PAGED_CARD_DOC])
    await getPublishedArticlesByTag('ai-ar', 'arq')
    expect(rpcMock).toHaveBeenLastCalledWith('get_published_article_cards_by_tag', {
      p_slug: 'ai-ar',
      p_lang: 'arq',
    })
  })
})
