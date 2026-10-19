import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fromMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
  },
}))

import {
  getPublishedArticles,
  getPublishedArticlesPage,
} from '../lib/supabase/queries/articles'

const ROW = {
  id: 'a1',
  status: 'published',
  featured: false,
  published_at: '2026-09-01T00:00:00Z',
  reading_time_minutes: 5,
  author_id: null,
  category_id: null,
  affiliate_link_id: null,
  download_link_id: null,
  video_url: null,
  software_name: null,
  software_version: null,
  download_url: null,
  article_translations: [
    {
      language_code: 'ar',
      title: 'عنوان المقال',
      slug: 'slug-1',
      excerpt: 'ملخص',
      body: 'نص',
    },
  ],
  article_media: [],
}

// Builds a chainable mock for supabase.from('articles').select(...).eq(...)...
// Every method returns the chain; the chain is thenable and resolves to the
// provided { data, error, count } so the awaited query resolves. Each call is
// logged to the returned `calls` array for assertions.
function mockQuery(result: {
  data?: unknown
  error?: unknown
  count?: number | null
}): { calls: string[]; selectArgs: string[] } {
  const calls: string[] = []
  const selectArgs: string[] = []
  const chain: Record<string, unknown> = {
    select: vi.fn((_select: string, opts?: { count?: string }) => {
      calls.push(`select:${opts?.count ?? 'plain'}`)
      selectArgs.push(_select)
      return chain
    }),
    eq: vi.fn((column: string, value: unknown) => {
      calls.push(`eq:${column}=${String(value)}`)
      return chain
    }),
    order: vi.fn((column: string) => {
      calls.push(`order:${column}`)
      return chain
    }),
    range: vi.fn((from: number, to: number) => {
      calls.push(`range:${from}-${to}`)
      return chain
    }),
  }
  Object.assign(chain, {
    then: (
      resolve: (value: {
        data: unknown
        error: unknown
        count: number | null
      }) => void,
    ) => {
      resolve({
        data: result.data ?? [],
        error: result.error ?? null,
        count: result.count ?? null,
      })
    },
  })
  fromMock.mockReturnValue(chain)
  return { calls, selectArgs }
}

describe('getPublishedArticlesPage', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('fetches page 1 with count, published filter and published_at DESC', async () => {
    const { calls, selectArgs } = mockQuery({ data: [ROW], count: 25 })
    const result = await getPublishedArticlesPage('ar', 1, 12)

    expect(fromMock).toHaveBeenCalledWith('articles')
    expect(calls).toContain('select:exact')
    expect(calls).toContain('eq:status=published')
    expect(calls).toContain('eq:article_translations.language_code=ar')
    expect(calls).toContain('order:published_at')
    expect(calls).toContain('range:0-11')
    expect(result.total).toBe(25)
    expect(result.items).toHaveLength(1)
    expect(result.items[0].slug).toBe('slug-1')
    // The public column list must never request the admin-only counter.
    expect(selectArgs[0]).not.toMatch(/views_count/)
    expect(selectArgs[0]).toMatch(/\bpublished_at\b/)
    expect(result.items[0]).not.toHaveProperty('viewsCount')
  })

  it('computes the range for later 1-based pages', async () => {
    const { calls } = mockQuery({ data: [], count: 120 })
    const result = await getPublishedArticlesPage('ar', 3, 12)
    expect(calls).toContain('range:24-35')
    expect(result).toEqual({ items: [], total: 120 })
  })

  it('clamps non-positive pages and page sizes to a valid window', async () => {
    const { calls } = mockQuery({ data: [], count: 8 })
    await getPublishedArticlesPage('ar', 0, 0)
    expect(calls).toContain('range:0-0')
  })

  it('falls back to the row count when the server count is missing', async () => {
    mockQuery({ data: [ROW, ROW], count: null })
    const result = await getPublishedArticlesPage('ar', 1, 12)
    expect(result.total).toBe(2)
  })

  it('throws when the query errors', async () => {
    mockQuery({ data: null, error: new Error('boom'), count: null })
    await expect(getPublishedArticlesPage('ar', 1, 12)).rejects.toThrow(
      'boom',
    )
  })

  it('carries the per-translation SEO fields through the full-detail article mapper', async () => {
    // getPublishedArticles reads the full articleSelect (toPublicArticle), which
    // includes the translation seo_title / meta_description columns.
    const row = {
      ...ROW,
      article_translations: [
        {
          ...ROW.article_translations[0],
          seo_title: 'عنوان SEO المحسّن',
          meta_description: 'وصف SEO مخصّص للمقال',
        },
      ],
    }
    mockQuery({ data: [row], count: 1 })
    const articles = await getPublishedArticles('ar')

    expect(articles[0].seoTitle).toBe('عنوان SEO المحسّن')
    expect(articles[0].metaDescription).toBe('وصف SEO مخصّص للمقال')
  })

  it('never carries the detail-only SEO fields on the lean card projection', async () => {
    // The paginated listing uses articleCardSelect -> toPublicCardArticle, which
    // deliberately empties every detail-only field (body, seo_title,
    // meta_description). Cards feed ArticleCard, never the article <head>.
    mockQuery({ data: [ROW], count: 1 })
    const result = await getPublishedArticlesPage('ar', 1, 12)

    expect(result.items[0]).toHaveProperty('seoTitle', null)
    expect(result.items[0]).toHaveProperty('metaDescription', null)
  })
})