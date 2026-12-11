import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomePage } from '../pages/HomePage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { getFeedMock, getPinnedMock } = vi.hoisted(() => ({
  getFeedMock: vi.fn(),
  getPinnedMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticlesPage: getFeedMock,
  getHomepageArticlesPage: getFeedMock,
  getFeaturedArticles: async () => [],
  getPublishedCategories: async () => [],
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

describe('HomePage pinned section', () => {
  it('shows pinned articles once and keeps the regular feed separate', async () => {
    getPinnedMock.mockResolvedValue([article('pin-1', 'pin-1')])
    getFeedMock.mockResolvedValue({
      items: [article('feed-1', 'feed-1')],
      total: 1,
    })

    renderHome()

    expect(await screen.findByText('مقالات مثبتة')).toBeInTheDocument()
    expect(await screen.findByText('عنوان pin-1')).toBeInTheDocument()
    expect(screen.getAllByText('عنوان pin-1')).toHaveLength(1)
    expect(screen.getByText('عنوان feed-1')).toBeInTheDocument()
    expect(screen.queryByText('مختارات التحرير')).not.toBeInTheDocument()
  })

  it('keeps the existing layout when nothing is pinned', async () => {
    getPinnedMock.mockResolvedValue([])
    getFeedMock.mockResolvedValue({
      items: [article('feed-1', 'feed-1')],
      total: 1,
    })

    renderHome()

    expect(await screen.findByText('عنوان feed-1')).toBeInTheDocument()
    expect(screen.queryByText('مقالات مثبتة')).not.toBeInTheDocument()
  })
})
