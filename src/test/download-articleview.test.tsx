import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

// ---------------------------------------------------------------------------
// Download redirect contract: a signed-in user renders the تحميل button
// pointing at /go/d/{slug} (the real destination stays hidden); articles
// without a download link keep the legacy file/URL behavior. Guests never get
// a navigable download link — they get a تحميل button that reveals a
// sign-in/register notice instead, and the real enforcement happens at the
// /go/d/ entry point.
// ---------------------------------------------------------------------------

function makeSession(): Session {
  return {
    access_token: 'access',
    refresh_token: 'refresh',
    expires_in: 3600,
    expires_at: 9999999999,
    token_type: 'bearer',
    user: {
      id: 'user-1',
      aud: 'authenticated',
      email: 'user@example.com',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
    },
  }
}

function makeAuthState(session: Session | null): AuthState {
  return {
    loading: false,
    session,
    isAdmin: false,
    aal: session ? 'aal1' : null,
    nextAal: session ? 'aal1' : null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
  }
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

function renderView(article: Article, auth: AuthState = makeAuthState(null)) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={auth}>
        <ArticleView article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

const AUTH = makeAuthState(makeSession())
const GUEST = makeAuthState(null)

describe('download redirect buttons (signed-in user)', () => {
  it('renders the button pointing to /go/d/{slug} with article attribution when a download link is set', () => {
    renderView(
      makeArticle({
        software: { name: 'App', version: '1.0', downloadUrl: null, downloadFile: null },
        downloadLink: { id: 'dl1', slug: 'my-app' },
      }),
      AUTH,
    )
    const link = screen.getByRole('link', { name: 'تحميل' })
    expect(link).toHaveAttribute('href', '/go/d/my-app?article=a1')
    expect(link.getAttribute('href')).not.toContain('download.example')
  })

  it('renders the legacy external download URL when no download link is set', () => {
    renderView(
      makeArticle({
        software: {
          name: 'App',
          version: null,
          downloadUrl: 'https://direct.example/app.zip',
          downloadFile: null,
        },
        downloadLink: null,
      }),
      AUTH,
    )
    expect(screen.getByRole('link', { name: 'تحميل' })).toHaveAttribute(
      'href',
      'https://direct.example/app.zip',
    )
  })

  it('does not render a /go/d/ link when the article has no download link', () => {
    renderView(makeArticle({ downloadLink: null }), AUTH)
    const links = screen.queryAllByRole('link')
    for (const link of links) {
      expect(link.getAttribute('href')).not.toContain('/go/d/')
    }
  })

  it('does not render the download button at all when the software block lacks any source', () => {
    renderView(makeArticle({ software: null, downloadLink: null }), AUTH)
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
  })

  it('never renders a non-http(s) legacy download URL (stored-XSS guard)', () => {
    renderView(
      makeArticle({
        software: {
          name: 'App',
          version: null,
          downloadUrl: 'javascript:alert(1)',
          downloadFile: null,
        },
        downloadLink: null,
      }),
      AUTH,
    )
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تحميل' })).not.toBeInTheDocument()
  })
})

describe('download gating (guest)', () => {
  it('never gives an unauthenticated visitor a navigable تحميل link', () => {
    renderView(
      makeArticle({
        software: { name: 'App', version: '1.0', downloadUrl: null, downloadFile: null },
        downloadLink: { id: 'dl1', slug: 'my-app' },
      }),
      GUEST,
    )
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تحميل' })).toBeInTheDocument()
    for (const link of screen.queryAllByRole('link')) {
      expect(link.getAttribute('href')).not.toContain('/go/d/')
    }
  })

  it('reveals the sign-in notice with login/register actions when a guest clicks تحميل', () => {
    renderView(
      makeArticle({
        software: { name: 'App', version: '1.0', downloadUrl: null, downloadFile: null },
        downloadLink: { id: 'dl1', slug: 'my-app' },
      }),
      GUEST,
    )
    expect(screen.queryByText(/لازم تسجل الدخول/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'تحميل' }))

    const message = screen.getByText(/لازم تسجل الدخول باش تقدر تحمّل البرامج والتطبيقات\./)
    expect(message).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'تسجيل الدخول' })).toHaveAttribute(
      'href',
      '/auth/login',
    )
    expect(screen.getByRole('link', { name: 'إنشاء حساب' })).toHaveAttribute(
      'href',
      '/auth/register',
    )
  })

  it('gates the legacy external download URL for guests too', () => {
    renderView(
      makeArticle({
        software: {
          name: 'App',
          version: null,
          downloadUrl: 'https://direct.example/app.zip',
          downloadFile: null,
        },
        downloadLink: null,
      }),
      GUEST,
    )
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تحميل' })).toBeInTheDocument()
  })
})

describe('standalone download CTA (no software metadata)', () => {
  it('renders a standalone تحميل CTA when software is absent but a download link exists', () => {
    renderView(
      makeArticle({
        software: null,
        downloadLink: { id: 'dl1', slug: 'advanced-systemcare' },
      }),
      AUTH,
    )
    const link = screen.getByRole('link', { name: 'تحميل' })
    expect(link).toHaveAttribute('href', '/go/d/advanced-systemcare?article=a1')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('preserves the article UUID attribution in the /go/d/ href', () => {
    const articleId = '02ebb81f-73be-4506-8be4-b8c7da2e4286'
    renderView(
      makeArticle({
        id: articleId,
        software: null,
        downloadLink: {
          id: '1cbbb622-ace0-4ae7-98e4-b7118b6724b8',
          slug: 'advanced-systemcare',
        },
      }),
      AUTH,
    )
    const link = screen.getByRole('link', { name: 'تحميل' })
    expect(link).toHaveAttribute(
      'href',
      `/go/d/advanced-systemcare?article=${articleId}`,
    )
    expect(link.getAttribute('href')).not.toContain('mega.nz')
  })

  it('renders no تحميل CTA when software and download link are both absent', () => {
    renderView(makeArticle({ software: null, downloadLink: null }), AUTH)
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تحميل' })).not.toBeInTheDocument()
  })

  it('keeps the software card with the download button when software metadata exists', () => {
    renderView(
      makeArticle({
        software: {
          name: 'Advanced SystemCare',
          version: 'Pro',
          downloadUrl: null,
          downloadFile: null,
        },
        downloadLink: { id: 'dl1', slug: 'advanced-systemcare' },
      }),
      AUTH,
    )
    expect(screen.getByText('Advanced SystemCare')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'تحميل' })
    expect(link).toHaveAttribute('href', '/go/d/advanced-systemcare?article=a1')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })
})