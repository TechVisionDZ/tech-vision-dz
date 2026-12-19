import { beforeEach, describe, expect, it, vi } from 'vitest'

const { state, fromMock } = vi.hoisted(() => ({
  state: {
    calls: [] as {
      table: string
      operation: string
      payload?: unknown
      options?: unknown
    }[],
    filters: [] as {
      table: string
      operation: string
      column: string
      value?: unknown
      values?: unknown
    }[],
    singleResult: { data: null as unknown, error: null as unknown },
    upsertError: null as unknown,
    deleteError: null as unknown,
  },
  fromMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
  },
}))

import {
  createArticleDraft,
  getArticleForEdit,
  updateArticleDraft,
  type ArticleEditorDraftInput,
  type ArticleForEdit,
} from '../admin/lib/adminQueries'

function record(
  table: string,
  operation: string,
  payload?: unknown,
  options?: unknown,
) {
  state.calls.push({ table, operation, payload, options })
}

function makeChain(table: string) {
  const chain = {
    select: () => chain,
    insert: (payload: unknown) => {
      record(table, 'insert', payload)
      return chain
    },
    update: (payload: unknown) => {
      record(table, 'update', payload)
      return chain
    },
    delete: () => {
      record(table, 'delete')
      return chain
    },
    upsert: (payload: unknown, options?: unknown) => {
      record(table, 'upsert', payload, options)
      return Promise.resolve({ error: state.upsertError })
    },
    eq: (column: string, value: unknown) => {
      state.filters.push({ table, operation: 'eq', column, value })
      return chain
    },
    notIn: (column: string, values: unknown) => {
      state.filters.push({ table, operation: 'notIn', column, values })
      return chain
    },
    in: (column: string, values: unknown) => {
      state.filters.push({ table, operation: 'in', column, values })
      return chain
    },
    order: () => chain,
    limit: () => chain,
    single: () => Promise.resolve(state.singleResult),
    maybeSingle: () => Promise.resolve(state.singleResult),
    then: (resolve: (value: unknown) => void) =>
      resolve({ data: null, error: state.deleteError }),
  }
  return chain
}

function draftInput(): ArticleEditorDraftInput {
  return {
    author_id: 'author-1',
    category_id: null,
    featured: false,
    reading_time_minutes: 4,
    scheduled_for: null,
    media_type: 'image',
    translations: [
      {
        language_code: 'arq',
        title: 'مقالة',
        slug: 'maqala',
        excerpt: 'ملخص',
        body: 'محتوى',
        seo_title: 'عنوان',
        meta_description: 'وصف',
        keywords: 'كلمات',
      },
      {
        language_code: 'ru',
        title: 'Привет мир',
        slug: 'privet-mir',
        excerpt: 'Краткое описание',
        body: 'Это русский текст статьи.',
        seo_title: 'Русский SEO заголовок',
        meta_description: 'Русское мета-описание',
        keywords: 'технологии, Россия',
      },
    ],
    tag_ids: [],
    cover_media_id: null,
    gallery_media_ids: [],
    video_url: null,
    video_media_id: null,
    software_name: null,
    software_version: null,
    download_url: null,
    download_media_id: null,
    affiliate_link_id: null,
    download_link_id: null,
  }
}

function russianTranslationPayload() {
  return {
    language_code: 'ru',
    title: 'Привет мир',
    slug: 'privet-mir',
    excerpt: 'Краткое описание',
    body: 'Это русский текст статьи.',
    seo_title: 'Русский SEO заголовок',
    meta_description: 'Русское мета-описание',
    keywords: 'технологии, Россия',
  }
}

beforeEach(() => {
  state.calls = []
  state.filters = []
  state.singleResult = { data: null, error: null }
  state.upsertError = null
  state.deleteError = null
  fromMock.mockReset()
  fromMock.mockImplementation((table: string) => makeChain(table))
})

describe('admin article queries preserve Russian translations', () => {
  it('saves a new Russian translation including SEO metadata', async () => {
    state.singleResult = { data: { id: 'article-1' }, error: null }

    await createArticleDraft(draftInput())

    const translationUpsert = state.calls.find(
      (call) =>
        call.table === 'article_translations' && call.operation === 'upsert',
    )
    expect(translationUpsert).toBeDefined()
    expect(translationUpsert?.payload).toEqual(
      expect.arrayContaining([
        expect.objectContaining(russianTranslationPayload()),
        expect.objectContaining({ language_code: 'arq', title: 'مقالة' }),
      ]),
    )
  })

  it('updates an existing Russian translation without changing the source translation', async () => {
    const input = draftInput()
    input.translations = input.translations.map((translation) =>
      translation.language_code === 'ru'
        ? { ...translation, seo_title: 'Новый русский SEO заголовок' }
        : translation,
    )

    await updateArticleDraft('article-1', input)

    const translationUpsert = state.calls.find(
      (call) =>
        call.table === 'article_translations' && call.operation === 'upsert',
    )
    expect(translationUpsert?.payload).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ...russianTranslationPayload(),
          seo_title: 'Новый русский SEO заголовок',
        }),
        expect.objectContaining({
          language_code: 'arq',
          title: 'مقالة',
          seo_title: 'عنوان',
        }),
      ]),
    )
  })

  it('loads an existing Russian translation with all SEO fields for editing', async () => {
    const articleRow = {
      id: 'article-1',
      status: 'draft',
      author_id: 'author-1',
      category_id: null,
      featured: false,
      published_at: null,
      scheduled_for: null,
      reading_time_minutes: 4,
      video_url: null,
      software_name: null,
      software_version: null,
      download_url: null,
      affiliate_link_id: null,
      download_link_id: null,
      article_translations: [
        {
          language_code: 'arq',
          title: 'مقالة',
          slug: 'maqala',
          excerpt: 'ملخص',
          body: 'محتوى',
          seo_title: 'عنوان',
          meta_description: 'وصف',
          keywords: 'كلمات',
        },
        {
          ...russianTranslationPayload(),
        },
      ],
      article_tags: [],
      article_media: [],
    }
    state.singleResult = { data: articleRow, error: null }

    const article = (await getArticleForEdit('article-1')) as ArticleForEdit
    const russian = article.translations.find((t) => t.language_code === 'ru')

    expect(russian).toEqual(russianTranslationPayload())
  })

  it('saving only Russian never deletes the other translations', async () => {
    const input = draftInput()
    input.translations = input.translations.filter(
      (translation) => translation.language_code === 'ru',
    )

    await updateArticleDraft('article-1', input)

    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'delete',
      ),
    ).toBe(false)
    const translationUpsert = state.calls.find(
      (call) =>
        call.table === 'article_translations' && call.operation === 'upsert',
    )
    expect(translationUpsert?.payload).toEqual([
      expect.objectContaining({ language_code: 'ru', title: 'Привет мир' }),
    ])
  })

  it('saving another language never deletes Russian', async () => {
    const input = draftInput()
    input.translations = input.translations.filter(
      (translation) => translation.language_code === 'arq',
    )

    await updateArticleDraft('article-1', input)

    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'delete',
      ),
    ).toBe(false)
    const translationUpsert = state.calls.find(
      (call) =>
        call.table === 'article_translations' && call.operation === 'upsert',
    )
    expect(translationUpsert?.payload).toEqual([
      expect.objectContaining({ language_code: 'arq', title: 'مقالة' }),
    ])
  })

  it('does not delete anything when a translation is incomplete', async () => {
    const input = draftInput()
    input.translations = [
      input.translations.find(
        (translation) => translation.language_code === 'arq',
      )!,
      {
        ...input.translations.find(
          (translation) => translation.language_code === 'ru',
        )!,
        title: '',
        slug: '',
      },
    ]

    await updateArticleDraft('article-1', input)

    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'delete',
      ),
    ).toBe(false)
    const translationUpsert = state.calls.find(
      (call) =>
        call.table === 'article_translations' && call.operation === 'upsert',
    )
    expect(translationUpsert?.payload).toEqual([
      expect.objectContaining({ language_code: 'arq' }),
    ])
  })

  it('does not delete anything when the translation payload is empty', async () => {
    const input = draftInput()
    input.translations = []

    await updateArticleDraft('article-1', input)

    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'delete',
      ),
    ).toBe(false)
    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'upsert',
      ),
    ).toBe(false)
  })

  it('deletes only translations the caller explicitly removes', async () => {
    const input = draftInput()
    input.removed_language_codes = ['fr']

    await updateArticleDraft('article-1', input)

    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'delete',
      ),
    ).toBe(true)
    expect(
      state.filters.filter(
        (filter) =>
          filter.table === 'article_translations' &&
          filter.operation === 'in',
      ),
    ).toEqual([
      {
        table: 'article_translations',
        operation: 'in',
        column: 'language_code',
        values: ['fr'],
      },
    ])
    expect(
      state.filters.some(
        (filter) =>
          filter.table === 'article_translations' &&
          filter.operation === 'notIn',
      ),
    ).toBe(false)
  })

  it('rejects duplicate language entries before writing translations', async () => {
    const input = draftInput()
    const russian = input.translations.find(
      (translation) => translation.language_code === 'ru',
    )!
    input.translations = [russian, { ...russian, title: 'Другой заголовок' }]

    await expect(updateArticleDraft('article-1', input)).rejects.toThrow(
      'Duplicate language code',
    )
    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'upsert',
      ),
    ).toBe(false)
  })

  it('rejects invalid language codes before writing translations', async () => {
    const input = draftInput()
    input.translations = [
      {
        ...input.translations[0],
        language_code: 'RU',
      },
    ]

    await expect(updateArticleDraft('article-1', input)).rejects.toThrow(
      'Invalid language code',
    )
    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'upsert',
      ),
    ).toBe(false)
  })

  it('rejects removing a language that is also being saved', async () => {
    const input = draftInput()
    input.removed_language_codes = ['ru']

    await expect(updateArticleDraft('article-1', input)).rejects.toThrow(
      'Cannot remove and keep the same language',
    )
    expect(
      state.calls.some(
        (call) =>
          call.table === 'article_translations' && call.operation === 'delete',
      ),
    ).toBe(false)
  })
})
