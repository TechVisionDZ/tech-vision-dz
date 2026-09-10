import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SearchPage } from '../pages/SearchPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { getArticlesMock } = vi.hoisted(() => ({
  getArticlesMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticles: getArticlesMock,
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
    viewsCount: 0,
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
    getArticlesMock.mockReset()
    getArticlesMock.mockResolvedValue(CORPUS)
  })

  it('paginates in-memory results with 12 per page', async () => {
    renderSearch('/search?q=عنوان')
    expect(
      await screen.findByText('30 نتيجة لـ "عنوان"'),
    ).toBeInTheDocument()
    expect(screen.getByText('عنوان 1')).toBeInTheDocument()
    expect(screen.getByText('عنوان 12')).toBeInTheDocument()
    expect(screen.queryByText('عنوان 13')).not.toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'التنقل بين الصفحات' }),
    ).toBeInTheDocument()
  })

  it('reads the page from the URL and slices accordingly', async () => {
    renderSearch('/search?q=عنوان&page=2')
    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(screen.queryByText('عنوان 12')).not.toBeInTheDocument()
  })

  it('goes to the previous page from page 3', async () => {
    renderSearch('/search?q=عنوان&page=3')
    expect(await screen.findByText('عنوان 25')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', {
      name: 'التنقل بين الصفحات',
    })
    fireEvent.click(within(nav).getByRole('button', { name: 'السابق' }))
    expect(await screen.findByText('عنوان 13')).toBeInTheDocument()
    expect(within(nav).getAllByRole('button', { name: /2/ })[0]).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows no pagination when a query has only one page', async () => {
    getArticlesMock.mockResolvedValue([CORPUS[0]])
    renderSearch('/search?q=عنوان')
    expect(await screen.findByText('1 نتيجة لـ "عنوان"')).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'التنقل بين الصفحات' }),
    ).toBeNull()
  })
})