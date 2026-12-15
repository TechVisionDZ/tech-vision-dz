import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomePage } from '../pages/HomePage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { getFeedMock, getFeaturedMock, getPinnedMock } = vi.hoisted(() => ({
  getFeedMock: vi.fn(),
  getFeaturedMock: vi.fn(),
  getPinnedMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticlesPage: getFeedMock,
  getHomepageArticlesPage: getFeedMock,
  getFeaturedArticles: getFeaturedMock,
  getPublishedCategories: async () => [],
  getPinnedArticles: getPinnedMock,
  getActivePoll: async () => null,
  votePoll: async () => ({ voted: true, alreadyVoted: false, totalVotes: 0, options: [] }),
  isValidEmail: () => true,
  markNewsletterAttempt: () => {},
  newsletterCooldownRemaining: () => 0,
  subscribeNewsletter: async () => 'ok',
}))

vi.mock('../components/PollWidget', () => ({
  PollWidget: () => <div data-testid="poll-widget" />,
}))

vi.mock('../components/PrayerTimesWidget', () => ({
  PrayerTimesWidget: () => <section data-testid="prayer-widget" />,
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

function article(id: string) {
  return {
    id,
    slug: id,
    title: `عنوان ${id}`,
    excerpt: '',
    body: null,
    publishedAt: '2026-09-01T00:00:00Z',
    featured: false,
    readingTimeMinutes: 3,
    category: { id: 'c1', slug: 'tech', name: 'تقنية', description: '' },
    author: { id: 'a1', slug: 'amin', name: 'أمين', bio: null, avatarUrl: null },
    tags: [],
    gallery: [],
    video: null,
    software: null,
    affiliateLinkId: null,
    downloadLink: null,
  }
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthContext.Provider value={NO_AUTH}>
        <HomePage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('Homepage section layout', () => {
  it('places the poll below Our Apps and the newsletter directly below Trustpilot', async () => {
    getPinnedMock.mockResolvedValue([article('pin-1'), article('pin-2')])
    getFeaturedMock.mockResolvedValue([
      article('hero'),
      article('pick-1'),
      article('pick-2'),
      article('pick-3'),
    ])
    getFeedMock.mockResolvedValue({
      items: [article('feed-1'), article('feed-2'), article('feed-3'), article('feed-4')],
      total: 4,
    })

    const { container } = renderHome()

    await screen.findByText('خليك قريب من TECH VISION')

    const sections = Array.from(container.querySelectorAll('section'))
    const indexOf = (element: Element | null) => sections.indexOf(element as HTMLElement)
    const apps = indexOf(screen.getByRole('heading', { name: 'تطبيقاتنا' }).closest('section'))
    const poll = indexOf(container.querySelector('.home-poll-section'))
    const prayer = indexOf(screen.getByTestId('prayer-widget'))
    const trustpilot = indexOf(screen.getByRole('heading', { name: 'رأيك يهمنا' }).closest('section'))
    const newsletter = indexOf(screen.getByRole('heading', { name: 'خليك قريب من TECH VISION' }).closest('section'))

    expect(apps).toBeGreaterThanOrEqual(0)
    expect(poll).toBe(apps + 1)
    expect(prayer).toBeGreaterThan(poll)
    expect(trustpilot).toBe(newsletter - 1)

    for (const name of ['NOOR', 'TECH VISION DZ', 'Notey']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0)
    }
    expect(container.querySelectorAll('.home-poll-section')).toHaveLength(1)
    expect(container.querySelectorAll('.newsletter')).toHaveLength(1)
    expect(screen.getAllByRole('heading', { name: 'تطبيقاتنا' })).toHaveLength(1)
    expect(screen.getAllByRole('heading', { name: 'رأيك يهمنا' })).toHaveLength(1)
  })

  it('uses the same default card variant throughout the homepage grids', async () => {
    getPinnedMock.mockResolvedValue([article('pin-1'), article('pin-2')])
    getFeaturedMock.mockResolvedValue([
      article('hero'),
      article('pick-1'),
      article('pick-2'),
      article('pick-3'),
    ])
    getFeedMock.mockResolvedValue({
      items: [article('feed-1'), article('feed-2'), article('feed-3'), article('feed-4')],
      total: 4,
    })

    const { container } = renderHome()

    await screen.findByText('عنوان feed-4')

    for (const selector of ['.featured-grid', '.editorial-mix', '.pinned-grid']) {
      const grid = container.querySelector(selector)
      expect(grid).not.toBeNull()
      const cards = Array.from(grid?.querySelectorAll('.article-card') ?? [])
      expect(cards.length).toBeGreaterThan(0)
      expect(cards.every((card) => card.getAttribute('data-variant') === 'default')).toBe(true)
      expect(cards.every((card) => card.querySelector('.article-card__excerpt'))).toBe(true)
      expect(grid?.querySelector('[data-variant="standard-wide"]')).toBeNull()
    }
  })
})
