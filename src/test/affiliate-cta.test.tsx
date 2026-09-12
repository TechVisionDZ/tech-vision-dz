import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

// ---------------------------------------------------------------------------
// Affiliate CTA contract: articles carrying an affiliate_link_id resolve the
// link slug ONLY through the secure resolver and render /go/{slug}?article=
// buttons; articles without an id render no CTA; resolver failures render no
// CTA. No affiliate_links query and no destination_url ever reaches the page.
// ---------------------------------------------------------------------------

const { resolveSpy } = vi.hoisted(() => ({
  resolveSpy: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  resolveAffiliateLinkById: resolveSpy,
}))

const VALID_LINK_ID = '9f3c61e8-6a2d-4b8e-9f10-8a2b3c4d5e6f'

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

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    slug: 'test-article',
    title: 'عنوان المقال',
    excerpt: 'ملخص',
    coverImage: 'https://example.com/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content: ['فقرة أولى'],
    featured: false,
    ...overrides,
  }
}

function renderView(article: Article) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleView article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('AffiliateCta in ArticleView', () => {
  beforeEach(() => {
    resolveSpy.mockReset()
  })

  it('renders NO CTA and never resolves when affiliateLinkId is null', () => {
    renderView(makeArticle({ affiliateLinkId: null }))
    expect(screen.queryByRole('link', { name: 'زيارة الموقع' })).not.toBeInTheDocument()
    expect(resolveSpy).not.toHaveBeenCalled()
  })

  it('renders NO CTA when affiliateLinkId is absent', () => {
    const article = makeArticle()
    delete article.affiliateLinkId
    renderView(article)
    expect(screen.queryByRole('link', { name: 'زيارة الموقع' })).not.toBeInTheDocument()
    expect(resolveSpy).not.toHaveBeenCalled()
  })

  it('resolves the slug through the secure resolver when an id exists', async () => {
    resolveSpy.mockResolvedValueOnce({ linkId: VALID_LINK_ID, slug: 'my-deal' })
    renderView(makeArticle({ affiliateLinkId: VALID_LINK_ID }))
    const link = await screen.findByRole('link', { name: 'زيارة الموقع' })
    expect(resolveSpy).toHaveBeenCalledTimes(1)
    expect(resolveSpy).toHaveBeenCalledWith(VALID_LINK_ID)
    expect(link).toHaveAttribute('href', `/go/my-deal?article=${encodeURIComponent('a1')}`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('builds the /go/{slug}?article={article.id} URL from the resolved slug', async () => {
    resolveSpy.mockResolvedValueOnce({ linkId: VALID_LINK_ID, slug: 'deal/With-Slashes' })
    renderView(makeArticle({ affiliateLinkId: VALID_LINK_ID }))
    const link = await screen.findByRole('link', { name: 'زيارة الموقع' })
    expect(link.getAttribute('href')).toBe(
      `/go/${encodeURIComponent('deal/With-Slashes')}?article=a1`,
    )
  })

  it('renders NO CTA when the resolver returns null (missing/paused/archived/error)', async () => {
    resolveSpy.mockResolvedValueOnce(null)
    renderView(makeArticle({ affiliateLinkId: VALID_LINK_ID }))
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledTimes(1)
    })
    expect(screen.queryByRole('link', { name: 'زيارة الموقع' })).not.toBeInTheDocument()
  })

  it('does not expose any destination_url or internal affiliate data in the DOM', async () => {
    resolveSpy.mockResolvedValueOnce({ linkId: VALID_LINK_ID, slug: 'my-deal' })
    renderView(makeArticle({ affiliateLinkId: VALID_LINK_ID }))
    const link = await screen.findByRole('link', { name: 'زيارة الموقع' })
    expect(link.getAttribute('href')).not.toContain('shop.example')
    expect(screen.queryByText(/shop\.example/i)).not.toBeInTheDocument()
  })

  it('keeps the affiliate disclosure alongside the CTA (relationship not hidden)', async () => {
    resolveSpy.mockResolvedValueOnce({ linkId: VALID_LINK_ID, slug: 'my-deal' })
    renderView(makeArticle({ affiliateLinkId: VALID_LINK_ID }))
    await screen.findByRole('link', { name: 'زيارة الموقع' })
    expect(screen.getByText(/روابط إحالة/i)).toBeInTheDocument()
  })
})