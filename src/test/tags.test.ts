import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock the Supabase client so the tag query layer can be exercised without a
// real backend. The mock returns active tag rows including their localized
// translations, matching the PostgREST shape returned by the projections used
// in tags.ts.
const { queryMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
}))

const TAG_ROWS = [
  {
    id: 'tag-1',
    slug: 'tech',
    is_active: true,
    tag_translations: [
      { language_code: 'ar', label: 'تقنية', slug: 'tech-ar' },
      { language_code: 'en', label: 'Tech', slug: 'tech' },
    ],
  },
  {
    id: 'tag-2',
    slug: 'ai',
    is_active: true,
    tag_translations: [
      { language_code: 'ar', label: 'الذكاء الاصطناعي', slug: 'ai-ar' },
      { language_code: 'en', label: 'AI', slug: 'ai' },
    ],
  },
  {
    id: 'tag-3',
    slug: 'inactive',
    is_active: false,
    tag_translations: [
      { language_code: 'ar', label: 'غير نشط', slug: 'inactive-ar' },
    ],
  },
]

// Mimic the PostgREST chain used by the tags query layer: `.eq(...)` filters
// are accumulated and applied before results are returned, mirroring how the
// real Supabase client narrows rows.
function buildTagsClient() {
  let activeOnly = false
  return {
    from: () => ({
      select: () => ({
        eq: (column: string, value: unknown) => {
          if (column === 'is_active') {
            activeOnly = Boolean(value)
          }
          return {
            order: () => {
              const rows = activeOnly
                ? TAG_ROWS.filter((r) => r.is_active)
                : TAG_ROWS
              return queryMock(rows.map((r) => ({ ...r })))
            },
          }
        },
      }),
    }),
  }
}

vi.mock('../lib/supabase/client', () => ({
  supabase: buildTagsClient(),
}))

import {
  getPublishedTagBySlug,
  getPublishedTags,
} from '../lib/supabase/queries/tags'

describe('tag query layer', () => {
  beforeEach(() => {
    queryMock.mockReset()
    queryMock.mockImplementation((rows: unknown[]) => ({
      data: rows,
      error: null,
    }))
  })

  it('returns published tags resolved to the requested language', async () => {
    const tags = await getPublishedTags('ar')
    expect(tags).toEqual([
      { id: 'tag-1', slug: 'tech-ar', label: 'تقنية' },
      { id: 'tag-2', slug: 'ai-ar', label: 'الذكاء الاصطناعي' },
    ])
  })

  it('filters out inactive tags', async () => {
    const tags = await getPublishedTags('ar')
    expect(tags.some((t) => t.id === 'tag-3')).toBe(false)
  })

  it('resolves a localized slug via the fetched list', async () => {
    const tag = await getPublishedTagBySlug('ai-ar', 'ar')
    expect(tag).toEqual({ id: 'tag-2', slug: 'ai-ar', label: 'الذكاء الاصطناعي' })
  })

  it('resolves an English slug when using that language', async () => {
    const tag = await getPublishedTagBySlug('ai', 'en')
    expect(tag?.label).toBe('AI')
  })

  it('returns null for an unknown slug (404 behaviour)', async () => {
    const tag = await getPublishedTagBySlug('does-not-exist', 'ar')
    expect(tag).toBeNull()
  })

  it('does not resolve a slug that only exists in another language', async () => {
    const tag = await getPublishedTagBySlug('tech', 'ar')
    expect(tag).toBeNull()
  })
})
