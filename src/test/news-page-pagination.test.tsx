import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { NewsPage } from '../pages/NewsPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { getPageMock } = vi.hoisted(() => ({
  getPageMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticlesPage: getPageMock,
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

const CORPUS = Array.from({ length: 30 }, (_, index) =>
  article(`art-${index + 1}`, `slug-${index + 1}`),
)

function renderNews(initialEntry = '/news') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthContext.Provider value={NO_AUTH}>
        <NewsPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('NewsPage pagination', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    getPageMock.mockReset()
    getPageMock.mockImplementation(
      (_lang: string, page: number, pageSize: number) =>
        Promise.resolve({
          items: CORPUS.slice((page - 1) * pageSize, page * pageSize),
          total: CORPUS.length,
        }),
    )
  })

  it('shows the first page of articles and the pagination control', async () => {
    renderNews()
    expect(await screen.findByText('عنوان art-1')).toBeInTheDocument()
    expect(screen.getByText('عنوان art-12')).toBeInTheDocument()
    expect(screen.queryByText('عنوان art-13')).not.toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'التنقل بين الصفحات' }),
    ).toBeInTheDocument()
    expect(getPageMock).toHaveBeenCalledWith('arq', 1, 12)
  })

  it('loads the requested page from the URL', async () => {
    renderNews('/news?page=2')
    expect(await screen.findByText('عنوان art-13')).toBeInTheDocument()
    expect(screen.queryByText('عنوان art-12')).not.toBeInTheDocument()
    expect(getPageMock).toHaveBeenCalledWith('arq', 2, 12)
  })

  it('clamps an out-of-range page to the last valid page', async () => {
    renderNews('/news?page=99')
    expect(await screen.findByText('عنوان art-25')).toBeInTheDocument()
    expect(getPageMock).toHaveBeenCalledWith('arq', 99, 12)
    expect(getPageMock).toHaveBeenLastCalledWith('arq', 3, 12)
  })

  it('navigates to another page when a numbered button is clicked', async () => {
    renderNews()
    fireEvent.click(
      await screen.findByRole('button', { name: '2' }),
    )
    expect(await screen.findByText('عنوان art-13')).toBeInTheDocument()
    expect(screen.queryByText('عنوان art-12')).not.toBeInTheDocument()
  })
})