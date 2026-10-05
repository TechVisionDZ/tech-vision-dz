import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SearchPage } from '../pages/SearchPage'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { PAGE_SIZE } from '../lib/pagination'

const { searchMock } = vi.hoisted(() => ({
  searchMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  searchPublishedArticles: searchMock,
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

// Stands in for the 0069 RPC: the database filters the corpus and returns only
// the requested page, alongside the exact total match count.
function respondWith(corpus: typeof CORPUS = CORPUS) {
  searchMock.mockImplementation(
    async (query: string, _lang: string, page: number, pageSize: number) => {
      const needle = query.trim().toLowerCase()
      const matched = corpus.filter((item) =>
        item.title.toLowerCase().includes(needle),
      )
      const start = (page - 1) * pageSize
      return {
        items: matched.slice(start, start + pageSize),
        total: matched.length,
      }
    },
  )
}

function renderSearch(initialEntry = '/search') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthContext.Provider value={NO_AUTH}>
        <SearchPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('SearchPage pagination', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    searchMock.mockReset()
    respondWith()
  })

  it('requests one page from the server and reports the exact total', async () => {
    renderSearch('/search?q=عنوان')

    expect(await screen.findByText('30 نتيجة لـ "عنوان"')).toBeInTheDocument()
    expect(screen.getByText('عنوان 1')).toBeInTheDocument()
    expect(screen.getByText('عنوان 12')).toBeInTheDocument()
    expect(screen.queryByText('عنوان 13')).not.toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'التنقل بين الصفحات' }),
    ).toBeInTheDocument()

    // Only the requested window is fetched: page 1 of 12, once.
    expect(searchMock).toHaveBeenCalledTimes(1)
    expect(searchMock).toHaveBeenCalledWith('عنوان', 'arq', 1, PAGE_SIZE)
  })

  it('reads the page from the URL and asks the server for it', async () => {
    renderSearch('/search?q=عنوان&page=2')

    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(screen.queryByText('عنوان 12')).not.toBeInTheDocument()
    expect(searchMock).toHaveBeenCalledWith('عنوان', 'arq', 2, PAGE_SIZE)
  })

  it('goes to the previous page from page 3', async () => {
    renderSearch('/search?q=عنوان&page=3')

    expect(await screen.findByText('عنوان 25')).toBeInTheDocument()
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'التنقل بين الصفحات' }),
      ).getByRole('button', { name: 'السابق' }),
    )

    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(searchMock).toHaveBeenLastCalledWith('عنوان', 'arq', 2, PAGE_SIZE)

    const nav = screen.getByRole('navigation', { name: 'التنقل بين الصفحات' })
    expect(within(nav).getAllByRole('button', { name: /2/ })[0]).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows no pagination when a query has only one page', async () => {
    respondWith([CORPUS[0]])
    renderSearch('/search?q=عنوان')

    expect(await screen.findByText('1 نتيجة لـ "عنوان"')).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'التنقل بين الصفحات' }),
    ).toBeNull()
  })

  it('does not hit the database without a query', async () => {
    renderSearch('/search')

    expect(
      await screen.findByText('أدخل كلمة للبحث في المقالات.'),
    ).toBeInTheDocument()
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('trims the submitted query and forwards the requested language', async () => {
    renderSearch('/search?q=%20%20%D8%B9%D9%86%D9%88%D8%A7%D9%86%20%20&lang=en')

    expect(await screen.findByText('عنوان 1')).toBeInTheDocument()
    expect(searchMock).toHaveBeenCalledWith('عنوان', 'en', 1, PAGE_SIZE)
  })

  it('reports zero results when the search request fails', async () => {
    searchMock.mockRejectedValue(new Error('network down'))
    renderSearch('/search?q=عنوان')

    expect(
      await screen.findByText('لا توجد نتائج لـ "عنوان"'),
    ).toBeInTheDocument()
    expect(screen.getByText('جرب البحث بكلمات أخرى.')).toBeInTheDocument()
  })

  it('ignores a response that arrives after the query changed', async () => {
    let resolveStale: ((value: unknown) => void) | undefined
    searchMock.mockImplementation((query: string) => {
      if (query === 'عنوان') {
        return new Promise((resolve) => {
          resolveStale = resolve
        })
      }
      return Promise.resolve({
        items: [{ ...article(99), title: 'نتيجة جديدة' }],
        total: 1,
      })
    })

    renderSearch('/search?q=عنوان')
    await screen.findAllByText('جاري التحميل...')

    fireEvent.change(screen.getByLabelText('البحث في المقالات'), {
      target: { value: 'كلمة' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'بحث' }))

    expect(await screen.findByText('نتيجة جديدة')).toBeInTheDocument()

    // The superseded first query finally answers: it must not replace the page.
    resolveStale?.({ items: [article(1)], total: 30 })
    await waitFor(() =>
      expect(screen.queryByText('عنوان 1')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('نتيجة جديدة')).toBeInTheDocument()
    expect(screen.getByText('1 نتيجة لـ "كلمة"')).toBeInTheDocument()
  })
})
