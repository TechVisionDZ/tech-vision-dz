import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useSearchParams } from 'react-router-dom'
import { HomePage } from '../pages/HomePage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const {
  getPageMock,
  getFeaturedMock,
  getCategoriesMock,
  getPinnedMock,
} = vi.hoisted(() => ({
  getPageMock: vi.fn(),
  getFeaturedMock: vi.fn(),
  getCategoriesMock: vi.fn(),
  getPinnedMock: vi.fn(),
}))

// getPublishedArticles is deliberately absent: HomePage must page the listing
// instead of fetching the whole corpus.
vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticlesPage: getPageMock,
  getHomepageArticlesPage: getPageMock,
  getFeaturedArticles: getFeaturedMock,
  getPublishedCategories: getCategoriesMock,
  getPinnedArticles: getPinnedMock,
  getActivePoll: async () => null,
  votePoll: async () => ({ voted: true, alreadyVoted: false, totalVotes: 0, options: [] }),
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

function addPrerenderedHero() {
  const payload = {
    id: 'hero-seed',
    slug: 'hero-seed',
    title: 'مقال مبدئي',
    excerpt: 'مقتطف المقال المبدئي',
    coverImage: '/hero.jpg',
    author: { slug: 'amin', name: 'أمين' },
    category: { slug: 'tech', name: 'تقنية' },
    readingTimeMinutes: 0,
  }
  const script = document.createElement('script')
  script.id = 'home-hero-data'
  script.type = 'application/json'
  script.textContent = JSON.stringify(payload)
  document.head.appendChild(script)
}

function PageSwitcher() {
  const [, setSearchParams] = useSearchParams()
  return (
    <button type="button" onClick={() => setSearchParams({ page: '2' })}>
      Switch to page 2
    </button>
  )
}

function LanguageSwitcher() {
  const [, setSearchParams] = useSearchParams()
  return (
    <button type="button" onClick={() => setSearchParams({ lang: 'fr' })}>
      Switch to French
    </button>
  )
}

describe('HomePage pagination', () => {
  beforeEach(() => {
    document.getElementById('home-hero-data')?.remove()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    getPageMock.mockReset()
    getFeaturedMock.mockReset()
    getCategoriesMock.mockReset()
    getPinnedMock.mockReset()
    getPageMock.mockImplementation(
      (_lang: string, page: number, pageSize: number) =>
        Promise.resolve({
          items: CORPUS.slice((page - 1) * pageSize, page * pageSize),
          total: CORPUS.length,
        }),
    )
    getFeaturedMock.mockResolvedValue([])
    getCategoriesMock.mockResolvedValue([])
    getPinnedMock.mockResolvedValue([])
  })

  it('requests only one page of articles instead of the whole corpus', async () => {
    renderHome()
    expect(await screen.findByText('عنوان art-1')).toBeInTheDocument()
    expect(getPageMock).toHaveBeenCalledWith('arq', 1, 12)
    expect(getPageMock).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('عنوان art-13')).not.toBeInTheDocument()
  })

  it('keeps the prerendered lead until the featured request settles', async () => {
    let resolvePage!: (result: {
      items: ReturnType<typeof article>[]
      total: number
    }) => void
    let resolveFeatured!: (result: ReturnType<typeof article>[]) => void
    getPageMock.mockReturnValue(
      new Promise((resolve) => {
        resolvePage = resolve
      }),
    )
    getFeaturedMock.mockReturnValue(
      new Promise((resolve) => {
        resolveFeatured = resolve
      }),
    )
    addPrerenderedHero()

    renderHome()

    expect(screen.getByRole('heading', { name: 'مقال مبدئي' })).toBeInTheDocument()
    expect(screen.getByText('0 دقائق قراءة')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'حفظ المقال' }),
    ).toBeInTheDocument()

    await act(async () => {
      resolvePage({ items: [article('feed', 'feed-article')], total: 1 })
    })

    expect(screen.getByRole('heading', { name: 'مقال مبدئي' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'عنوان feed' })).toBeNull()

    await act(async () => {
      resolveFeatured([
        {
          ...article('featured', 'featured-article'),
          featured: true,
          readingTimeMinutes: 0,
        },
      ])
    })

    expect(
      await screen.findByRole('heading', { name: 'عنوان featured' }),
    ).toBeInTheDocument()
    expect(screen.getByText('0 دقائق قراءة')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'مقال مبدئي' })).toBeNull()
  })

  it('ignores a page response after navigation has started a newer request', async () => {
    let resolveFirstPage!: (result: {
      items: ReturnType<typeof article>[]
      total: number
    }) => void
    getPageMock.mockImplementation((_language: string, page: number) => {
      if (page === 1) {
        return new Promise((resolve) => {
          resolveFirstPage = resolve
        })
      }
      return Promise.resolve({
        items: [article('new-page', 'new-page-article')],
        total: 13,
      })
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthContext.Provider value={NO_AUTH}>
          <PageSwitcher />
          <HomePage />
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Switch to page 2' }))
    expect(
      await screen.findByRole('heading', { name: 'عنوان new-page' }),
    ).toBeInTheDocument()

    await act(async () => {
      resolveFirstPage({ items: [article('stale-page', 'stale-article')], total: 30 })
    })

    expect(screen.getByRole('heading', { name: 'عنوان new-page' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'عنوان stale-page' })).toBeNull()
  })

  it('ignores a featured response from a language that is no longer active', async () => {
    let resolveArabicFeatured!: (result: ReturnType<typeof article>[]) => void
    getFeaturedMock.mockImplementation((language: string) => {
      if (language === 'arq') {
        return new Promise((resolve) => {
          resolveArabicFeatured = resolve
        })
      }
      return Promise.resolve([
        { ...article('fr-featured', 'fr-featured-article'), featured: true },
      ])
    })
    getPageMock.mockImplementation((language: string) =>
      Promise.resolve({
        items: [article(`${language}-feed`, `${language}-feed-article`)],
        total: 1,
      }),
    )

    render(
      <MemoryRouter initialEntries={['/?lang=arq']}>
        <AuthContext.Provider value={NO_AUTH}>
          <LanguageSwitcher />
          <HomePage />
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Switch to French' }))
    expect(
      await screen.findByRole('heading', { name: 'عنوان fr-featured' }),
    ).toBeInTheDocument()

    await act(async () => {
      resolveArabicFeatured([
        { ...article('stale-arq', 'stale-arq-article'), featured: true },
      ])
    })

    expect(screen.getByRole('heading', { name: 'عنوان fr-featured' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'عنوان stale-arq' })).toBeNull()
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

  it.each(['/?lang=en', '/?lang=fr'])(
    'keeps homepage canonical and og:url at the root for %s',
    async (initialEntry) => {
      renderHome(initialEntry)
      expect(await screen.findByText('عنوان art-1')).toBeInTheDocument()

      const canonicals = document.head.querySelectorAll('link[rel="canonical"]')
      const ogUrls = document.head.querySelectorAll('meta[property="og:url"]')
      const canonical = canonicals.item(0)?.getAttribute('href')

      expect(canonicals).toHaveLength(1)
      expect(ogUrls).toHaveLength(1)
      expect(canonical).toMatch(/^https?:\/\/[^/]+\/$/)
      expect(ogUrls.item(0)?.getAttribute('content')).toBe(canonical)
    },
  )

  it('does not re-request categories or featured picks when paging', async () => {
    renderHome()
    await screen.findByText('عنوان art-1')
    fireEvent.click(await screen.findByRole('button', { name: '2' }))
    expect(await screen.findByText('عنوان art-13')).toBeInTheDocument()
    expect(getCategoriesMock).toHaveBeenCalledTimes(1)
    expect(getFeaturedMock).toHaveBeenCalledTimes(1)
  })

  it('leads with the editor pick and never repeats it as an editorial pick', async () => {
    getFeaturedMock.mockResolvedValue([
      { ...article('f1', 'pick-1'), featured: true },
      { ...article('f2', 'pick-2'), featured: true },
      { ...article('f3', 'pick-3'), featured: true },
    ])

    renderHome()

    expect(await screen.findByText('عنوان f1')).toBeInTheDocument()
    // The lead is the newest featured story (real articles.featured data), not
    // the always-false client-side hero flag it used to look for.
    expect(screen.getAllByText('عنوان f1')).toHaveLength(1)
    expect(screen.getByText('مختارات التحرير')).toBeInTheDocument()
    expect(screen.getByText('عنوان f2')).toBeInTheDocument()
    expect(screen.getByText('عنوان f3')).toBeInTheDocument()
    // 'الأكثر رواجاً' had no public popularity signal behind it and rendered an
    // empty state on every visit, so the block is gone rather than faked.
    expect(screen.queryByText('الأكثر رواجاً')).not.toBeInTheDocument()
  })

  it('hides the editorial section when the only pick is already the lead', async () => {
    getFeaturedMock.mockResolvedValue([
      { ...article('f1', 'pick-1'), featured: true },
    ])

    renderHome()

    expect(await screen.findByText('عنوان f1')).toBeInTheDocument()
    expect(screen.queryByText('مختارات التحرير')).not.toBeInTheDocument()
    expect(screen.queryByText('لا توجد قصص مميزة بعد.')).not.toBeInTheDocument()
  })

  it('shows each story once across the rail and the latest grid', async () => {
    renderHome()

    expect(await screen.findByText('عنوان art-1')).toBeInTheDocument()
    for (let index = 1; index <= 12; index += 1) {
      expect(screen.getAllByText(`عنوان art-${index}`)).toHaveLength(1)
    }
  })

  it('keeps the latest grid populated when the page has only a few stories', async () => {
    getPageMock.mockResolvedValue({
      items: CORPUS.slice(0, 4),
      total: 4,
    })

    renderHome()

    expect(await screen.findByText('عنوان art-1')).toBeInTheDocument()
    for (let index = 1; index <= 4; index += 1) {
      expect(screen.getAllByText(`عنوان art-${index}`)).toHaveLength(1)
    }
    expect(screen.getByText('آخر الأخبار')).toBeInTheDocument()
  })

  it('clamps an out-of-range page to the last valid page', async () => {
    renderHome('/?page=99')
    expect(await screen.findByText('عنوان art-25')).toBeInTheDocument()
    expect(getPageMock).toHaveBeenLastCalledWith('arq', 3, 12)
  })
})
