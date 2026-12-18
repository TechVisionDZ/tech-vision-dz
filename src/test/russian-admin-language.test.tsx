import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { ArticleEditor } from '../admin/components/ArticleEditor/ArticleEditor'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type {
  ArticleForEdit,
  EditorAuthorOption,
} from '../admin/lib/adminQueries'

const {
  getLanguagesMock,
  getArticleForEditMock,
  createArticleDraftMock,
  updateArticleDraftMock,
  publishArticleMock,
  setArticleStatusMock,
  deleteArticleMock,
  getEditorAuthorsMock,
  getEditorCategoriesMock,
  getEditorMediaMock,
  getEditorTagsMock,
  uploadAdminMediaMock,
  createEditorTagMock,
  writeAdminAuditLogMock,
  getEditorAffiliateLinksMock,
  getEditorDownloadLinksMock,
} = vi.hoisted(() => ({
  getLanguagesMock: vi.fn(),
  getArticleForEditMock: vi.fn(),
  createArticleDraftMock: vi.fn(),
  updateArticleDraftMock: vi.fn(),
  publishArticleMock: vi.fn(),
  setArticleStatusMock: vi.fn(),
  deleteArticleMock: vi.fn(),
  getEditorAuthorsMock: vi.fn(),
  getEditorCategoriesMock: vi.fn(),
  getEditorMediaMock: vi.fn(),
  getEditorTagsMock: vi.fn(),
  uploadAdminMediaMock: vi.fn(),
  createEditorTagMock: vi.fn(),
  writeAdminAuditLogMock: vi.fn(),
  getEditorAffiliateLinksMock: vi.fn(),
  getEditorDownloadLinksMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getActiveLanguages: getLanguagesMock,
}))

vi.mock('../admin/lib/adminQueries', () => ({
  createArticleDraft: createArticleDraftMock,
  updateArticleDraft: updateArticleDraftMock,
  publishArticle: publishArticleMock,
  setArticleStatus: setArticleStatusMock,
  deleteArticle: deleteArticleMock,
  getArticleForEdit: getArticleForEditMock,
  getEditorAuthors: getEditorAuthorsMock,
  getEditorCategories: getEditorCategoriesMock,
  getEditorMedia: getEditorMediaMock,
  getEditorTags: getEditorTagsMock,
  uploadAdminMedia: uploadAdminMediaMock,
  createEditorTag: createEditorTagMock,
  writeAdminAuditLog: writeAdminAuditLogMock,
  getEditorAffiliateLinks: getEditorAffiliateLinksMock,
  getEditorDownloadLinks: getEditorDownloadLinksMock,
}))

const LANGUAGES = [
  {
    code: 'arq',
    name: 'Algerian Arabic',
    native_name: 'الدارجة',
    is_rtl: true,
    is_primary: true,
    is_active: true,
    sort_order: 5,
  },
  {
    code: 'ar',
    name: 'Arabic',
    native_name: 'العربية الفصحى',
    is_rtl: true,
    is_primary: false,
    is_active: true,
    sort_order: 10,
  },
  {
    code: 'en',
    name: 'English',
    native_name: 'English',
    is_rtl: false,
    is_primary: false,
    is_active: true,
    sort_order: 30,
  },
  {
    code: 'fr',
    name: 'French',
    native_name: 'Français',
    is_rtl: false,
    is_primary: false,
    is_active: true,
    sort_order: 20,
  },
  {
    code: 'ru',
    name: 'Russian',
    native_name: 'Русский',
    is_rtl: false,
    is_primary: false,
    is_active: true,
    sort_order: 40,
  },
]

const AUTHORS: EditorAuthorOption[] = [
  {
    id: 'author-1',
    profile_id: null,
    names: { arq: 'كاتب', ru: 'Автор' },
  },
]

function makeSession(): Session {
  return {
    access_token: 'access',
    refresh_token: 'refresh',
    expires_in: 3600,
    expires_at: 9999999999,
    token_type: 'bearer',
    user: {
      id: 'admin-1',
      aud: 'authenticated',
      email: 'admin@example.com',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
    },
  }
}

const AUTH: AuthState = {
  loading: false,
  session: makeSession(),
  isAdmin: true,
  aal: 'aal2',
  nextAal: 'aal2',
  mfaNeeded: false,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
}

function russianArticle(): ArticleForEdit {
  return {
    id: 'article-1',
    status: 'draft',
    media_type: 'image',
    author_id: 'author-1',
    category_id: null,
    featured: false,
    published_at: null,
    scheduled_for: null,
    reading_time_minutes: 4,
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

function renderEditor(articleId?: string) {
  return render(
    <MemoryRouter initialEntries={['/admin/articles/new']}>
      <AuthContext.Provider value={AUTH}>
        <Routes>
          <Route
            path="*"
            element={<ArticleEditor articleId={articleId} />}
          />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

function controlFor(label: string) {
  const node = screen.getByText(label)
  const control = node.parentElement?.querySelector(
    'input, textarea, select',
  )
  if (!control) {
    throw new Error(`No form control found for label: ${label}`)
  }
  return control as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
}

async function selectRussianTab() {
  const tab = await screen.findByRole('tab', { name: /Русский/ })
  fireEvent.click(tab)
  return tab
}

beforeEach(() => {
  getLanguagesMock.mockReset()
  getArticleForEditMock.mockReset()
  createArticleDraftMock.mockReset()
  updateArticleDraftMock.mockReset()
  publishArticleMock.mockReset()
  setArticleStatusMock.mockReset()
  deleteArticleMock.mockReset()
  getEditorAuthorsMock.mockReset()
  getEditorCategoriesMock.mockReset()
  getEditorMediaMock.mockReset()
  getEditorTagsMock.mockReset()
  uploadAdminMediaMock.mockReset()
  createEditorTagMock.mockReset()
  writeAdminAuditLogMock.mockReset()
  getEditorAffiliateLinksMock.mockReset()
  getEditorDownloadLinksMock.mockReset()

  getLanguagesMock.mockResolvedValue(LANGUAGES)
  getArticleForEditMock.mockResolvedValue(null)
  createArticleDraftMock.mockResolvedValue('article-1')
  updateArticleDraftMock.mockResolvedValue(undefined)
  publishArticleMock.mockResolvedValue(undefined)
  setArticleStatusMock.mockResolvedValue(undefined)
  deleteArticleMock.mockResolvedValue(undefined)
  getEditorAuthorsMock.mockResolvedValue(AUTHORS)
  getEditorCategoriesMock.mockResolvedValue([])
  getEditorMediaMock.mockResolvedValue([])
  getEditorTagsMock.mockResolvedValue([])
  uploadAdminMediaMock.mockResolvedValue(null)
  createEditorTagMock.mockResolvedValue(null)
  writeAdminAuditLogMock.mockResolvedValue(undefined)
  getEditorAffiliateLinksMock.mockResolvedValue([])
  getEditorDownloadLinksMock.mockResolvedValue([])
})

describe('admin article editor Russian integration', () => {
  it('shows Russian in the language tabs and saves a new Russian translation with SEO metadata', async () => {
    renderEditor()
    await selectRussianTab()

    expect(screen.getByText('العنوان (ru)')).toBeInTheDocument()
    expect(screen.getByText('الرابط (slug) (ru)')).toBeInTheDocument()

    const title = controlFor('العنوان (ru)')
    fireEvent.change(title, { target: { value: 'Привет мир' } })
    expect(title.value).toBe('Привет мир')
    expect(controlFor('الرابط (slug) (ru)').value).toBe('privet-mir')

    fireEvent.change(controlFor('الملخص (excerpt)'), {
      target: { value: 'Краткое описание' },
    })
    fireEvent.change(controlFor('المحتوى (body)'), {
      target: { value: 'Это русский текст статьи.' },
    })
    fireEvent.change(controlFor('عنوان SEO'), {
      target: { value: 'Русский SEO заголовок' },
    })
    fireEvent.change(controlFor('وصف ميتا'), {
      target: { value: 'Русское мета-описание' },
    })
    fireEvent.change(controlFor('الكلمات المفتاحية'), {
      target: { value: 'технологии, Россия' },
    })
    fireEvent.change(controlFor('الكاتب (مطلوب)'), {
      target: { value: 'author-1' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'حفظ كمسودة' }))

    await waitFor(() => {
      expect(createArticleDraftMock).toHaveBeenCalledTimes(1)
    })

    const input = createArticleDraftMock.mock.calls[0][0] as {
      translations: {
        language_code: string
        title: string
        slug: string
        excerpt: string
        body: string
        seo_title: string
        meta_description: string
        keywords: string
      }[]
    }
    const russian = input.translations.find((t) => t.language_code === 'ru')
    expect(russian).toMatchObject({
      title: 'Привет мир',
      slug: 'privet-mir',
      excerpt: 'Краткое описание',
      body: 'Это русский текст статьи.',
      seo_title: 'Русский SEO заголовок',
      meta_description: 'Русское мета-описание',
      keywords: 'технологии, Россия',
    })
  })

  it('loads an existing Russian translation for editing without touching other languages', async () => {
    getArticleForEditMock.mockResolvedValue(russianArticle())
    renderEditor('article-1')

    await selectRussianTab()

    expect(controlFor('العنوان (ru)').value).toBe('Привет мир')
    expect(controlFor('الرابط (slug) (ru)').value).toBe('privet-mir')
    expect(controlFor('المحتوى (body)').value).toBe(
      'Это русский текст статьи.',
    )
    expect(controlFor('عنوان SEO').value).toBe('Русский SEO заголовок')
    expect(controlFor('وصف ميتا').value).toBe('Русское мета-описание')

    fireEvent.change(controlFor('عنوان SEO'), {
      target: { value: 'Новый русский SEO заголовок' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'حفظ كمسودة' }))

    await waitFor(() => {
      expect(updateArticleDraftMock).toHaveBeenCalledTimes(1)
    })

    const [articleId, input] = updateArticleDraftMock.mock.calls[0] as [
      string,
      {
        translations: {
          language_code: string
          title: string
          seo_title: string
        }[]
      },
    ]
    expect(articleId).toBe('article-1')
    expect(
      input.translations.find((t) => t.language_code === 'ru'),
    ).toMatchObject({
      title: 'Привет мир',
      seo_title: 'Новый русский SEO заголовок',
    })
    expect(
      input.translations.find((t) => t.language_code === 'arq'),
    ).toMatchObject({
      title: 'مقالة',
      seo_title: 'عنوان',
    })
  })

  it('previews Russian content in LTR instead of the admin RTL shell', async () => {
    getArticleForEditMock.mockResolvedValue(russianArticle())
    renderEditor('article-1')

    await selectRussianTab()
    fireEvent.click(screen.getByRole('button', { name: 'معاينة' }))

    const heading = await screen.findByRole('heading', {
      level: 1,
      name: 'Привет мир',
    })
    const preview = heading.closest('.admin-editor__preview')
    expect(preview).toHaveAttribute('dir', 'ltr')
  })
})
