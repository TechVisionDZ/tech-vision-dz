import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSavedArticles } from '../lib/supabase/queries/savedArticles'
import { DEFAULT_LANGUAGE } from '../lib/locale'

// ---------------------------------------------------------------------------
// Regression test for P0-B2: the "saved articles" list on /account/saved was
// always empty because getSavedArticles selected columns that do not exist on
// the articles table (slug/title/excerpt/cover live on article_translations,
// and the cover is a media row attached via article_media role='cover').
//
// The fix embeds article_translations (requested language first, any as a
// fallback) and article_media → media; RLS on the articles relation still
// filters non-published articles. These tests exercise the query layer with a
// mocked Supabase client.
// ---------------------------------------------------------------------------

const { getUserMock, fromMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  fromMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    auth: { getUser: (...args: unknown[]) => getUserMock(...args) },
    from: (...args: unknown[]) => fromMock(...args),
  },
}))

function chainResolve(payload: unknown) {
  const chain: Record<string, unknown> = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    order: vi.fn(() => chain),
  }
  Object.assign(chain, {
    then: (resolve: (value: { data: unknown; error: unknown }) => void) => {
      resolve({ data: payload, error: null })
    },
  })
  return chain
}

function savedRow(overrides: Record<string, unknown> = {}) {
  return {
    created_at: '2026-08-25T09:00:00Z',
    article_id: 'art-1',
          article: {
            id: 'art-1',
            article_translations: [
        {
          language_code: DEFAULT_LANGUAGE,
          title: 'عنوان بالدارجة',
          slug: 'darja-slug',
          excerpt: 'ملخص بالدارجة',
        },
        { language_code: 'en', title: 'EN title', slug: 'en-slug', excerpt: null },
      ],
      article_media: [
        {
          role: 'cover',
          media: { storage_path: 'covers/dz.jpg', bucket: 'media' },
        },
      ],
    },
    ...overrides,
  }
}

describe('getSavedArticles query layer (P0-B2 regression)', () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
  })

  it('returns nothing without a signed-in user', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } })
    await expect(getSavedArticles()).resolves.toEqual([])
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('returns a mapped saved article when the joined article exists', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    fromMock.mockReturnValue(chainResolve([savedRow()]))

    const items = await getSavedArticles()
    expect(items).toHaveLength(1)
    expect(items[0]).toEqual({
      savedAt: '2026-08-25T09:00:00Z',
      id: 'art-1',
      slug: 'darja-slug',
      title: 'عنوان بالدارجة',
      excerpt: 'ملخص بالدارجة',
      cover: { bucket: 'media', storagePath: 'covers/dz.jpg' },
    })
  })

  it('prefers the DEFAULT_LANGUAGE translation over other locales', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    fromMock.mockReturnValue(
      chainResolve([
        savedRow({
          article: {
            id: 'art-1',
            article_translations: [
              {
                language_code: 'fr',
                title: 'Titre FR',
                slug: 'fr-slug',
                excerpt: 'Extrait FR',
              },
            ],
            article_media: [],
          },
        }),
      ]),
    )

    const items = await getSavedArticles()
    expect(items).toHaveLength(1)
    expect(items[0].slug).toBe('fr-slug')
    expect(items[0].title).toBe('Titre FR')
  })

  it('drops rows whose article relation is missing (unpublished/deleted)', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    fromMock.mockReturnValue(
      chainResolve([
        savedRow({ article: null }),
        savedRow({ article_id: 'art-2' }),
      ]),
    )

    const items = await getSavedArticles()
    expect(items).toHaveLength(1)
    expect(items[0].id).toBe('art-2')
  })

  it('drops rows with no article translation at all', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    fromMock.mockReturnValue(
      chainResolve([
        savedRow({ article: { id: 'art-1', article_translations: [], article_media: [] } }),
      ]),
    )

    await expect(getSavedArticles()).resolves.toEqual([])
  })

  it('renders null cover when no cover media row exists', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    fromMock.mockReturnValue(
      chainResolve([
        savedRow({
          article: {
            id: 'art-1',
            article_translations: [
              {
                language_code: DEFAULT_LANGUAGE,
                title: 'عنوان',
                slug: 'slug-1',
                excerpt: null,
              },
            ],
            article_media: [{ role: 'inline', media: null }],
          },
        }),
      ]),
    )

    const items = await getSavedArticles()
    expect(items).toHaveLength(1)
    expect(items[0].cover).toBeNull()
    expect(items[0].excerpt).toBeNull()
  })

  it('builds the select from article_translations + article_media, never articles columns', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    const chain = chainResolve([])
    fromMock.mockReturnValue(chain)

    await getSavedArticles()

    const selectArg = (chain.select as ReturnType<typeof vi.fn>).mock.calls[0][0] as string
    expect(selectArg).toContain('article_translations')
    expect(selectArg).toContain('article_media')
    // The embedded relation select is `article:articles (...)`, and the content
    // fields must come from the nested relations only.
    expect(selectArg).toMatch(/article:articles\s*\(/)
    expect(selectArg).not.toMatch(/article:articles\s*\(\s*slug/)
  })

  it('never requests the publication date, which the saved list does not display', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    const chain = chainResolve([])
    fromMock.mockReturnValue(chain)

    await getSavedArticles()

    const selectArg = (chain.select as ReturnType<typeof vi.fn>).mock.calls[0][0] as string
    expect(selectArg).not.toMatch(/published_at/)
    expect(selectArg).not.toMatch(/views_count/)
  })
})