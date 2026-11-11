import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { PublicArticle } from '../lib/supabase/types'
import { FALLBACK_SETTINGS } from '../lib/site'

// ---------------------------------------------------------------------------
// ArticlePage runtime <head> wiring.
//
// The build-time prerenderer (scripts/generate-og.mjs) writes the article
// <head> into the served HTML, and the SPA rebuilds it on hydration through
// usePageMeta. This suite pins the ArticlePage half of that contract against a
// payload shaped like a live get_published_article_by_slug document:
//
//   title       = seo_title || article title   (the h1 keeps the article title)
//   description = meta_description -> excerpt -> body -> site description
//
// It reuses the mock/render harness of src/test/article-privacy.test.tsx (same
// vi.mock of the query layer, same AuthContext wrapper, same document.head
// reset) so it exercises the real route without a new testing framework.
// ---------------------------------------------------------------------------

const { bySlugMock, alternatesMock } = vi.hoisted(() => ({
  bySlugMock: vi.fn(),
  alternatesMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticleBySlug: bySlugMock,
  getArticleTranslationAlternates: alternatesMock,
  resolveAffiliateLinkById: vi.fn().mockResolvedValue(null),
}))

import { ArticlePage } from '../pages/ArticlePage'

// Shaped like a real published-article RPC document (translation fields
// flattened onto the row by mapRpcArticle), minus the SEO fields under test.
const BASE_DOC: PublicArticle = {
  id: 'art-seo-1',
  slug: 'my-article',
  title: 'عنوان المقال',
  excerpt: 'ملخص المقال',
  body: 'الفقرة الأولى\n\nالفقرة الثانية',
  publishedAt: '2026-09-28T13:20:32.000Z',
  featured: false,
  readingTimeMinutes: 3,
  category: { id: 'c1', slug: 'apps', name: 'البرامج والتطبيقات', description: '' },
  author: {
    id: 'a1',
    slug: 'tech-vision-dz',
    name: 'TECH VISION DZ',
    bio: null,
    avatarUrl: null,
  },
  tags: [],
  cover: null,
  gallery: [],
  video: null,
  software: null,
  affiliateLinkId: null,
  downloadLink: null,
}

function makeAuthState(): AuthState {
  return {
    loading: false,
    session: null,
    isAdmin: false,
    aal: null,
    nextAal: null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
  }
}

function renderArticleRoute(entry = '/article/my-article') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthContext.Provider value={makeAuthState()}>
        <Routes>
          <Route path="/article/:slug" element={<ArticlePage />} />
          <Route path="/:lang/article/:slug" element={<ArticlePage />} />
          <Route path="/404" element={<div>not found</div>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

function readCanonical(): string | null {
  return (
    document.head
      .querySelector('link[rel="canonical"]')
      ?.getAttribute('href') ?? null
  )
}

function readMeta(attribute: 'name' | 'property', key: string): string | null {
  return (
    document.head
      .querySelector(`meta[${attribute}="${key}"]`)
      ?.getAttribute('content') ?? null
  )
}

function newsArticleBlock(): Record<string, unknown> {
  const blocks = [
    ...document.head.querySelectorAll('script[type="application/ld+json"]'),
  ].map((node) => JSON.parse(node.textContent ?? 'null') as Record<string, unknown>)
  const news = blocks.find((block) => block['@type'] === 'NewsArticle')
  if (!news) {
    throw new Error('NewsArticle JSON-LD block is missing from the head')
  }
  return news
}

// The first render (before the article resolves) also runs usePageMeta with an
// empty object, so the site-wide description can already be present. The
// article-specific head is written in the same effect pass as the canonical
// link, so waiting for that link guarantees we assert the post-article state.
async function waitForArticleHead() {
  await waitFor(() => {
    expect(document.head.querySelector('link[rel="canonical"]')).not.toBeNull()
  })
}

describe('ArticlePage SEO metadata wiring', () => {
  beforeEach(() => {
    bySlugMock.mockReset()
    alternatesMock.mockReset()
    alternatesMock.mockResolvedValue([])
    document.head.innerHTML = ''
    document.title = ''
  })

  it('uses seo_title for the document title while the h1 keeps the article title', async () => {
    bySlugMock.mockResolvedValue({ ...BASE_DOC, seoTitle: 'عنوان SEO المحسّن' })
    renderArticleRoute()

    await waitForArticleHead()
    expect(document.title).toBe('عنوان SEO المحسّن | TECH VISION DZ')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'عنوان المقال',
    )
  })

  it('emits the resolved description into the document meta, og/twitter and JSON-LD', async () => {
    bySlugMock.mockResolvedValue({
      ...BASE_DOC,
      metaDescription: 'وصف ميتا مخصّص للمقال',
    })
    renderArticleRoute()

    await waitForArticleHead()
    expect(readMeta('name', 'description')).toBe('وصف ميتا مخصّص للمقال')
    expect(readMeta('property', 'og:description')).toBe('وصف ميتا مخصّص للمقال')
    expect(readMeta('name', 'twitter:description')).toBe('وصف ميتا مخصّص للمقال')
    expect(newsArticleBlock().description).toBe('وصف ميتا مخصّص للمقال')
  })

  it('prefers meta_description over the excerpt and the body', async () => {
    bySlugMock.mockResolvedValue({
      ...BASE_DOC,
      metaDescription: 'وصف الميتا',
      excerpt: 'ملخص المقال',
      body: '<p>نص المقال الكامل</p>',
    })
    renderArticleRoute()

    await waitForArticleHead()
    expect(readMeta('name', 'description')).toBe('وصف الميتا')
  })

  it('falls back to the excerpt when no SEO fields are set', async () => {
    bySlugMock.mockResolvedValue({ ...BASE_DOC, excerpt: 'ملخص المقال' })
    renderArticleRoute()

    await waitForArticleHead()
    expect(readMeta('name', 'description')).toBe('ملخص المقال')
    expect(document.title).toBe('عنوان المقال | TECH VISION DZ')
    expect(newsArticleBlock().description).toBe('ملخص المقال')
  })

  it('falls back to the HTML-stripped body when the excerpt is empty', async () => {
    bySlugMock.mockResolvedValue({
      ...BASE_DOC,
      excerpt: null,
      body: '<p>الفقرة <strong>الأولى</strong></p><p>والفقرة الثانية</p>',
    })
    renderArticleRoute()

    await waitForArticleHead()
    expect(readMeta('name', 'description')).toBe(
      'الفقرة الأولى والفقرة الثانية',
    )
  })

  it('keeps the prerenderer-compatible favicon fallback for a coverless article', async () => {
    bySlugMock.mockResolvedValue(BASE_DOC)
    renderArticleRoute()

    await waitForArticleHead()
    // scripts/generate-og.mjs serves the same fallback into the static HTML for
    // an article without a cover; the runtime head must not contradict it.
    expect(readMeta('property', 'og:image')).toMatch(/\/favicon\.png$/)
    expect(readMeta('property', 'og:image:width')).toBe('512')
    expect(readMeta('name', 'twitter:card')).toBe('summary_large_image')
  })

  // Regression: every translation used to canonicalise to the Darija source
  // while also listing itself as an hreflang alternate, which told search
  // engines the translation was a duplicate and kept /en|/fr|/ru out of the
  // index. Each language page must canonicalise to itself.
  it('canonicalises the source article to its own URL', async () => {
    bySlugMock.mockResolvedValue(BASE_DOC)
    renderArticleRoute()

    await waitForArticleHead()
    expect(readCanonical()).toMatch(/\/article\/my-article\/$/)
  })

  it('canonicalises a translated article to its own language URL', async () => {
    alternatesMock.mockResolvedValue([
      { languageCode: 'arq', slug: 'source-article' },
      { languageCode: 'en', slug: 'my-article' },
    ])
    bySlugMock.mockResolvedValue(BASE_DOC)
    renderArticleRoute('/en/article/my-article')

    await waitForArticleHead()
    expect(readCanonical()).toMatch(/\/en\/article\/my-article\/$/)
  })

  it('falls back to the site description when meta, excerpt and body are all empty', async () => {
    bySlugMock.mockResolvedValue({ ...BASE_DOC, excerpt: null, body: null })
    renderArticleRoute()

    await waitForArticleHead()
    expect(readMeta('name', 'description')).toBe(FALLBACK_SETTINGS.description)
    // Nothing article-specific to say, so the JSON-LD block omits description.
    expect(newsArticleBlock()).not.toHaveProperty('description')
  })
})
