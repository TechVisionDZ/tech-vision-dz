import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

// ---------------------------------------------------------------------------
// Download redirect contract: articles carrying a downloadLink render the
// تحميل button pointing at /go/d/{slug} (the real destination stays hidden);
// articles without one keep the legacy file/URL behavior and never render a
// /go/d/ link.
// ---------------------------------------------------------------------------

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

describe('download redirect buttons', () => {
  it('renders the button pointing to /go/d/{slug} with article attribution when a download link is set', () => {
    renderView(
      makeArticle({
        software: { name: 'App', version: '1.0', downloadUrl: null, downloadFile: null },
        downloadLink: { id: 'dl1', slug: 'my-app' },
      }),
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
    )
    expect(screen.getByRole('link', { name: 'تحميل' })).toHaveAttribute(
      'href',
      'https://direct.example/app.zip',
    )
  })

  it('does not render a /go/d/ link when the article has no download link', () => {
    renderView(makeArticle({ downloadLink: null }))
    const links = screen.queryAllByRole('link')
    for (const link of links) {
      expect(link.getAttribute('href')).not.toContain('/go/d/')
    }
  })

  it('does not render the download button at all when the software block lacks any source', () => {
    renderView(makeArticle({ software: null, downloadLink: null }))
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
  })
})

describe('standalone download CTA (no software metadata)', () => {
  it('renders a standalone تحميل CTA when software is absent but a download link exists', () => {
    renderView(
      makeArticle({
        software: null,
        downloadLink: { id: 'dl1', slug: 'advanced-systemcare' },
      }),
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
    )
    const link = screen.getByRole('link', { name: 'تحميل' })
    expect(link).toHaveAttribute(
      'href',
      `/go/d/advanced-systemcare?article=${articleId}`,
    )
    expect(link.getAttribute('href')).not.toContain('mega.nz')
  })

  it('renders no تحميل CTA when software and download link are both absent', () => {
    renderView(makeArticle({ software: null, downloadLink: null }))
    expect(screen.queryByRole('link', { name: 'تحميل' })).not.toBeInTheDocument()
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
    )
    expect(screen.getByText('Advanced SystemCare')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'تحميل' })
    expect(link).toHaveAttribute('href', '/go/d/advanced-systemcare?article=a1')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })
})