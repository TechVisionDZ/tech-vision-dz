import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

// ---------------------------------------------------------------------------
// Download contract: every visitor — signed in or not — renders the تحميل
// link pointing at /go/d/{slug} (the real destination stays hidden behind the
// slug); articles without a download link keep the legacy file/URL behavior.
// The auth context is supplied only to prove the button no longer depends on
// the session.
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

describe('download links for an unauthenticated visitor', () => {
  it('gives a guest the same navigable /go/d/{slug} link as a signed-in user', () => {
    renderView(
      makeArticle({
        software: { name: 'App', version: '1.0', downloadUrl: null, downloadFile: null },
        downloadLink: { id: 'dl1', slug: 'my-app' },
      }),
      GUEST,
    )
    const link = screen.getByRole('link', { name: 'تحميل' })
    expect(link).toHaveAttribute('href', '/go/d/my-app?article=a1')
    expect(screen.queryByRole('button', { name: 'تحميل' })).not.toBeInTheDocument()
  })

  it('never asks a guest to sign in or register', () => {
    renderView(
      makeArticle({
        software: { name: 'App', version: '1.0', downloadUrl: null, downloadFile: null },
        downloadLink: { id: 'dl1', slug: 'my-app' },
      }),
      GUEST,
    )
    expect(screen.queryByText(/لازم تسجل الدخول/)).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'تسجيل الدخول' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'إنشاء حساب' })).not.toBeInTheDocument()
  })

  it('exposes the legacy external download URL to guests as well', () => {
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
    expect(screen.getByRole('link', { name: 'تحميل' })).toHaveAttribute(
      'href',
      'https://direct.example/app.zip',
    )
  })

  it('still hides a non-http(s) download URL from guests (stored-XSS guard)', () => {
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
      GUEST,
    )
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تحميل' })).not.toBeInTheDocument()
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