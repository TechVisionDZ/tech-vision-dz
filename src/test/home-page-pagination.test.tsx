import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomePage } from '../pages/HomePage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const {
  getPageMock,
  getFeaturedMock,
  getCategoriesMock,
} = vi.hoisted(() => ({
  getPageMock: vi.fn(),
  getFeaturedMock: vi.fn(),
  getCategoriesMock: vi.fn(),
}))

// getPublishedArticles is deliberately absent: HomePage must page the listing
// instead of fetching the whole corpus.
vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticlesPage: getPageMock,
  getFeaturedArticles: getFeaturedMock,
  getPublishedCategories: getCategoriesMock,
  isValidEmail: () => true,
  markNewsletterAttempt: () => {},
  newsletterCooldownRemaining: () => 0,
  subscribeNewsletter: async () => 'ok',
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

function article(id: string, slug: string) {
  return {
    id,
    slug,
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

const CORPUS = Array.from({ length: 30 }, (_, index) =>
  article(`art-${index + 1}`, `slug-${index + 1}`),
)

function renderHome(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthContext.Provider value={NO_AUTH}>
        <HomePage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('HomePage pagination', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    getPageMock.mockReset()
    getFeaturedMock.mockReset()
    getCategoriesMock.mockReset()
    getPageMock.mockImplementation(
      (_lang: string, page: number, pageSize: number) =>
        Promise.resolve({
          items: CORPUS.slice((page - 1) * pageSize, page * pageSize),
          total: CORPUS.length,
        }),
    )
    getFeaturedMock.mockResolvedValue([])
    getCategoriesMock.mockResolvedValue([])
  })

  it('requests only one page of articles instead of the whole corpus', async () => {
    renderHome()
    expect(await screen.findByText('عنوان art-1')).toBeInTheDocument()
    expect(getPageMock).toHaveBeenCalledWith('arq', 1, 12)
    expect(getPageMock).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('عنوان art-13')).not.toBeInTheDocument()
  })

  it('shows a pagination control under the latest-news grid', async () => {
    renderHome()
    expect(
      await screen.findByRole('navigation', { name: 'التنقل بين الصفحات' }),
    ).toBeInTheDocument()
  })

  it('loads the page requested in the URL', async () => {
    renderHome('/?page=2')
    expect(await screen.findByText('عنوان art-13')).toBeInTheDocument()
    expect(screen.queryByText('عنوان art-12')).not.toBeInTheDocument()
    expect(getPageMock).toHaveBeenCalledWith('arq', 2, 12)
  })

  it('does not re-request categories or featured picks when paging', async () => {
    renderHome()
    await screen.findByText('عنوان art-1')
    fireEvent.click(await screen.findByRole('button', { name: '2' }))
    expect(await screen.findByText('عنوان art-13')).toBeInTheDocument()
    expect(getCategoriesMock).toHaveBeenCalledTimes(1)
    expect(getFeaturedMock).toHaveBeenCalledTimes(1)
  })

  it('clamps an out-of-range page to the last valid page', async () => {
    renderHome('/?page=99')
    expect(await screen.findByText('عنوان art-25')).toBeInTheDocument()
    expect(getPageMock).toHaveBeenLastCalledWith('arq', 3, 12)
  })
})
