import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { CategoryPage } from '../pages/CategoryPage'
import { AuthorPage } from '../pages/AuthorPage'
import { TagPage } from '../pages/TagPage'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { PAGE_SIZE } from '../lib/pagination'

// Phase 4 page-level coverage: the category / author / tag listing pages now ask
// Postgres for exactly one page (window + count in SQL) instead of downloading a
// whole listing and slicing it. These tests drive the mocked query layer so the
// assertions are about request shape and rendering, not about SQL.
const {
  categoryPageMock,
  authorPageMock,
  tagPageMock,
  categoryHeaderMock,
  authorHeaderMock,
  tagHeaderMock,
} = vi.hoisted(() => ({
  categoryPageMock: vi.fn(),
  authorPageMock: vi.fn(),
  tagPageMock: vi.fn(),
  categoryHeaderMock: vi.fn(),
  authorHeaderMock: vi.fn(),
  tagHeaderMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticlesByCategoryPage: categoryPageMock,
  getPublishedArticlesByAuthorPage: authorPageMock,
  getPublishedArticlesByTagPage: tagPageMock,
  getPublishedCategoryBySlug: categoryHeaderMock,
  getAuthorBySlug: authorHeaderMock,
  getPublishedTagBySlug: tagHeaderMock,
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

function article(id: number) {
  return {
    id: `art-${id}`,
    slug: `slug-${id}`,
    title: `عنوان ${id}`,
    excerpt: '',
    body: null,
    publishedAt: '2026-09-01T00:00:00Z',
    featured: false,
    readingTimeMinutes: 3,
    category: { id: 'c1', slug: 'tech', name: 'تقنية', description: '' },
    author: {
      id: 'a1',
      slug: 'amin',
      name: 'أمين',
      bio: null,
      avatarUrl: null,
    },
    tags: [],
    gallery: [],
    video: null,
    software: null,
    affiliateLinkId: null,
    downloadLink: null,
  }
}

const CORPUS = Array.from({ length: 30 }, (_, index) => article(index + 1))

// Stands in for the 0070 RPC: the database filters, counts and windows, and
// returns only the requested page.
function respondWithPage(corpus: typeof CORPUS = CORPUS) {
  const respond = (_slug: string, _lang: string, page: number, pageSize: number) => {
    const start = (page - 1) * pageSize
    return Promise.resolve({
      items: corpus.slice(start, start + pageSize),
      total: corpus.length,
    })
  }
  categoryPageMock.mockImplementation(respond)
  authorPageMock.mockImplementation(respond)
  tagPageMock.mockImplementation(respond)
}

const CATEGORY = { id: 'c1', slug: 'tech', name: 'تقنية', description: 'وصف' }
const AUTHOR = { id: 'a1', slug: 'amin', name: 'أمين', bio: 'نبذة', avatarUrl: null }
const TAG = { id: 't1', slug: 'ai', label: 'ذكاء اصطناعي' }

const PAGINATION_NAV = 'التنقل بين الصفحات'

function renderPage(
  Page: typeof CategoryPage | typeof AuthorPage | typeof TagPage,
  path: string,
  entry: string,
) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthContext.Provider value={NO_AUTH}>
        <Routes>
          <Route path={path} element={<Page />} />
          <Route path="/404" element={<h1>404</h1>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('CategoryPage server-side pagination', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    categoryPageMock.mockReset()
    authorPageMock.mockReset()
    tagPageMock.mockReset()
    categoryHeaderMock.mockReset()
    authorHeaderMock.mockReset()
    tagHeaderMock.mockReset()
    respondWithPage()
    categoryHeaderMock.mockResolvedValue(CATEGORY)
    authorHeaderMock.mockResolvedValue(AUTHOR)
    tagHeaderMock.mockResolvedValue(TAG)
  })

  it('requests only one page and renders exactly what the server returned', async () => {
    renderPage(CategoryPage, '/category/:slug', '/category/tech')

    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(screen.getByText('عنوان 12')).toBeInTheDocument()
    // Page 2 of the same corpus is never transferred.
    expect(screen.queryByText('عنوان 13')).not.toBeInTheDocument()
    expect(screen.queryByText('عنوان 30')).not.toBeInTheDocument()

    expect(categoryPageMock).toHaveBeenCalledTimes(1)
    expect(categoryPageMock).toHaveBeenCalledWith('tech', 'arq', 1, PAGE_SIZE)
    expect(
      screen.getByRole('navigation', { name: PAGINATION_NAV }),
    ).toBeInTheDocument()
  })

  it('builds the pagination control from the server total, not the page length', async () => {
    renderPage(CategoryPage, '/category/:slug', '/category/tech')

    await screen.findByText('عنوان 1')
    const nav = screen.getByRole('navigation', { name: PAGINATION_NAV })
    // 30 matches / 12 per page => 3 pages.
    expect(within(nav).getByRole('button', { name: '3' })).toBeInTheDocument()
  })

  it('reads the page from the URL and asks the server for that page', async () => {
    renderPage(CategoryPage, '/category/:slug', '/category/tech?page=2')

    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(screen.queryByText('عنوان 12')).not.toBeInTheDocument()
    expect(categoryPageMock).toHaveBeenCalledWith('tech', 'arq', 2, PAGE_SIZE)
  })

  it('refetches the article page but NOT the header when the page changes', async () => {
    renderPage(CategoryPage, '/category/:slug', '/category/tech')
    await screen.findByText('عنوان 1')
    expect(categoryHeaderMock).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: '2' }))

    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(categoryPageMock).toHaveBeenCalledTimes(2)
    expect(categoryPageMock).toHaveBeenLastCalledWith('tech', 'arq', 2, PAGE_SIZE)
    // The header entity must not be re-requested on a page change.
    expect(categoryHeaderMock).toHaveBeenCalledTimes(1)
  })

  it('hides the pagination control for a single-page listing', async () => {
    respondWithPage([CORPUS[0], CORPUS[1]])
    renderPage(CategoryPage, '/category/:slug', '/category/tech')

    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: PAGINATION_NAV }),
    ).toBeNull()
  })

  it('shows the existing Arabic empty state when nothing matches', async () => {
    categoryPageMock.mockResolvedValue({ items: [], total: 0 })
    renderPage(CategoryPage, '/category/:slug', '/category/tech')

    expect(
      await screen.findByText('لا توجد مقالات في هذا التصنيف بعد.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: PAGINATION_NAV }),
    ).toBeNull()
  })

  it('renders an empty listing rather than crashing when the request fails', async () => {
    categoryPageMock.mockRejectedValue(new Error('network down'))
    renderPage(CategoryPage, '/category/:slug', '/category/tech')

    expect(
      await screen.findByText('لا توجد مقالات في هذا التصنيف بعد.'),
    ).toBeInTheDocument()
  })

  it('clamps a deep-linked out-of-range page to the last valid page', async () => {
    renderPage(CategoryPage, '/category/:slug', '/category/tech?page=99')

    // The server returns nothing for offset 1172 but reports total 30, so the
    // clamp effect pulls the user back to page 3 (offset 24).
    expect(await screen.findByText('عنوان 25')).toBeInTheDocument()
    expect(categoryPageMock).toHaveBeenCalledWith('tech', 'arq', 99, PAGE_SIZE)
    expect(categoryPageMock).toHaveBeenLastCalledWith('tech', 'arq', 3, PAGE_SIZE)
    expect(
      screen.getByRole('navigation', { name: PAGINATION_NAV }),
    ).toBeInTheDocument()
  })

  it('keeps the first card as a standard-wide card', async () => {
    renderPage(CategoryPage, '/category/:slug', '/category/tech')
    await screen.findByText('عنوان 1')
    expect(
      document.querySelector('article[data-variant="standard-wide"]'),
    ).toBeInTheDocument()
    // Only the first card is wide; the rest are default.
    expect(document.querySelectorAll('article[data-variant="default"]')).toHaveLength(
      11,
    )
  })

  it('redirects to /404 when the category does not exist', async () => {
    categoryHeaderMock.mockResolvedValue(null)
    renderPage(CategoryPage, '/category/:slug', '/category/missing')

    expect(await screen.findByText('404')).toBeInTheDocument()
    expect(categoryHeaderMock).toHaveBeenCalledTimes(1)
  })
})

describe('AuthorPage server-side pagination', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    categoryPageMock.mockReset()
    authorPageMock.mockReset()
    tagPageMock.mockReset()
    categoryHeaderMock.mockReset()
    authorHeaderMock.mockReset()
    tagHeaderMock.mockReset()
    respondWithPage()
    categoryHeaderMock.mockResolvedValue(CATEGORY)
    authorHeaderMock.mockResolvedValue(AUTHOR)
    tagHeaderMock.mockResolvedValue(TAG)
  })

  it('requests one page and renders only the returned items', async () => {
    renderPage(AuthorPage, '/author/:slug', '/author/amin')

    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(screen.getByText('عنوان 12')).toBeInTheDocument()
    expect(screen.queryByText('عنوان 13')).not.toBeInTheDocument()
    expect(authorPageMock).toHaveBeenCalledTimes(1)
    expect(authorPageMock).toHaveBeenCalledWith('amin', 'arq', 1, PAGE_SIZE)
  })

  it('keeps the author profile header visible and does not refetch it on page change', async () => {
    renderPage(AuthorPage, '/author/:slug', '/author/amin')
    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'أمين' })).toBeInTheDocument()
    expect(authorHeaderMock).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: '2' }))

    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(authorPageMock).toHaveBeenLastCalledWith('amin', 'arq', 2, PAGE_SIZE)
    expect(authorHeaderMock).toHaveBeenCalledTimes(1)
  })

  it('reads the page from the URL', async () => {
    renderPage(AuthorPage, '/author/:slug', '/author/amin?page=3')

    expect(await screen.findByText('عنوان 25')).toBeInTheDocument()
    expect(authorPageMock).toHaveBeenCalledWith('amin', 'arq', 3, PAGE_SIZE)
  })

  it('hides pagination for a single-page author listing', async () => {
    respondWithPage([CORPUS[0]])
    renderPage(AuthorPage, '/author/:slug', '/author/amin')

    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: PAGINATION_NAV }),
    ).toBeNull()
  })

  it('shows the existing Arabic empty state for an author with no articles', async () => {
    authorPageMock.mockResolvedValue({ items: [], total: 0 })
    renderPage(AuthorPage, '/author/:slug', '/author/amin')

    expect(
      await screen.findByText('لا توجد مقالات لهذا الكاتب بعد.'),
    ).toBeInTheDocument()
  })

  it('renders an empty listing rather than crashing when the request fails', async () => {
    authorPageMock.mockRejectedValue(new Error('network down'))
    renderPage(AuthorPage, '/author/:slug', '/author/amin')

    expect(
      await screen.findByText('لا توجد مقالات لهذا الكاتب بعد.'),
    ).toBeInTheDocument()
  })

  it('clamps a deep-linked out-of-range page', async () => {
    renderPage(AuthorPage, '/author/:slug', '/author/amin?page=99')

    expect(await screen.findByText('عنوان 25')).toBeInTheDocument()
    expect(authorPageMock).toHaveBeenLastCalledWith('amin', 'arq', 3, PAGE_SIZE)
  })
})

describe('TagPage server-side pagination', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    categoryPageMock.mockReset()
    authorPageMock.mockReset()
    tagPageMock.mockReset()
    categoryHeaderMock.mockReset()
    authorHeaderMock.mockReset()
    tagHeaderMock.mockReset()
    respondWithPage()
    categoryHeaderMock.mockResolvedValue(CATEGORY)
    authorHeaderMock.mockResolvedValue(AUTHOR)
    tagHeaderMock.mockResolvedValue(TAG)
  })

  it('requests one page and renders only the returned items', async () => {
    renderPage(TagPage, '/tag/:slug', '/tag/ai')

    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(screen.getByText('عنوان 12')).toBeInTheDocument()
    expect(screen.queryByText('عنوان 13')).not.toBeInTheDocument()
    expect(tagPageMock).toHaveBeenCalledTimes(1)
    expect(tagPageMock).toHaveBeenCalledWith('ai', 'arq', 1, PAGE_SIZE)
  })

  it('keeps the tag header visible and does not refetch it on page change', async () => {
    renderPage(TagPage, '/tag/:slug', '/tag/ai')
    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'ذكاء اصطناعي' }),
    ).toBeInTheDocument()
    expect(tagHeaderMock).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: '2' }))

    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(tagPageMock).toHaveBeenLastCalledWith('ai', 'arq', 2, PAGE_SIZE)
    expect(tagHeaderMock).toHaveBeenCalledTimes(1)
  })

  it('represents tag matches as one card per article', async () => {
    // The 0070 tag RPC dedups in SQL via EXISTS; the page renders exactly the
    // items it is handed, with no client-side grouping or de-duplication.
    tagPageMock.mockResolvedValue({ items: [CORPUS[0]], total: 1 })
    renderPage(TagPage, '/tag/:slug', '/tag/ai')

    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(document.querySelectorAll('article.article-card')).toHaveLength(1)
  })

  it('shows the existing Arabic empty state when the tag has no articles', async () => {
    tagPageMock.mockResolvedValue({ items: [], total: 0 })
    renderPage(TagPage, '/tag/:slug', '/tag/ai')

    expect(
      await screen.findByText('لا توجد مقالات تحت هذا الوسم بعد.'),
    ).toBeInTheDocument()
  })

  it('renders an empty listing rather than crashing when the request fails', async () => {
    tagPageMock.mockRejectedValue(new Error('network down'))
    renderPage(TagPage, '/tag/:slug', '/tag/ai')

    expect(
      await screen.findByText('لا توجد مقالات تحت هذا الوسم بعد.'),
    ).toBeInTheDocument()
  })

  it('clamps a deep-linked out-of-range page', async () => {
    renderPage(TagPage, '/tag/:slug', '/tag/ai?page=99')

    expect(await screen.findByText('عنوان 25')).toBeInTheDocument()
    expect(tagPageMock).toHaveBeenLastCalledWith('ai', 'arq', 3, PAGE_SIZE)
  })

  it('keeps the first card as a standard-wide card', async () => {
    renderPage(TagPage, '/tag/:slug', '/tag/ai')
    await screen.findByText('عنوان 1')
    expect(
      document.querySelector('article[data-variant="standard-wide"]'),
    ).toBeInTheDocument()
    expect(document.querySelectorAll('article[data-variant="default"]')).toHaveLength(
      11,
    )
  })
})
