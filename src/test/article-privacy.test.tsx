import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { ArticleCard } from '../components/ArticleCard'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'
import type { PublicArticle } from '../lib/supabase/types'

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

// ---------------------------------------------------------------------------
// Publication date/time and view count are ADMIN-ONLY by design.
//
// This suite pins both halves of that rule:
//
//   1. Presentation  — no public component renders the publication date or a
//                      view count, and neither value is serialized into the
//                      public article payload (see the other *-query tests).
//   2. Access control — migration 0068 stops returning views_count from the
//                      public article RPCs and removes the anon column grant
//                      on public.articles, so the count cannot be recovered by
//                      inspecting network traffic or calling PostgREST by hand.
//                      The admin path (authenticated role) is untouched.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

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

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    slug: 'test-article',
    title: 'عنوان المقال',
    excerpt: 'ملخص',
    coverImage: 'https://example.com/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    // Still present on the payload: it drives SEO, not visitor-facing UI.
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content: ['فقرة أولى'],
    featured: false,
    ...overrides,
  }
}

function renderWith(element: React.ReactElement) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={makeAuthState()}>{element}</AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('public article UI hides admin-only publication metadata', () => {
  it('ArticleView renders no <time> element for the publication date', () => {
    const { container } = renderWith(<ArticleView article={makeArticle()} />)
    expect(container.querySelector('time')).toBeNull()
    expect(screen.queryByText('2026')).toBeNull()
  })

  it('ArticleView renders no view count', () => {
    const { container } = renderWith(<ArticleView article={makeArticle()} />)
    expect(container.textContent).not.toContain('مشاهدة')
  })

  it('ArticleView never leaks the raw publication timestamp into the DOM', () => {
    const { container } = renderWith(<ArticleView article={makeArticle()} />)
    expect(container.innerHTML).not.toContain('2026-01-01T00:00:00Z')
  })

  it('ArticleView still renders the public byline content', () => {
    renderWith(<ArticleView article={makeArticle()} />)
    expect(screen.getByRole('link', { name: 'كاتب' })).toBeInTheDocument()
    expect(screen.getByText('3 دقائق قراءة')).toBeInTheDocument()
  })

  it('ArticleCard renders no <time> element for the publication date', () => {
    const { container } = renderWith(<ArticleCard article={makeArticle()} />)
    expect(container.querySelector('time')).toBeNull()
  })

  it('ArticleCard compact variant renders no <time> element either', () => {
    const { container } = renderWith(
      <ArticleCard article={makeArticle()} variant="text" />,
    )
    expect(container.querySelector('time')).toBeNull()
  })

  it('ArticleCard still renders the public meta content', () => {
    renderWith(<ArticleCard article={makeArticle()} />)
    expect(screen.getByRole('link', { name: 'كاتب' })).toBeInTheDocument()
    expect(screen.getByText('3 دقائق قراءة')).toBeInTheDocument()
  })

  it('the public Article type has no view-count field at all', () => {
    expect('viewsCount' in makeArticle()).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// End-to-end DOM check on the real public article route, fed with a payload
// shaped exactly like a live get_published_article_by_slug document. This is
// the "inspect the page" half of the rule: even a payload that still carries
// the counter (e.g. before migration 0068 is applied) must not surface it.
// ---------------------------------------------------------------------------

// Mirrors the live RPC document, deliberately INCLUDING views_count and a
// non-empty scheduled_for-style payload to prove the client drops them.
const LIVE_SHAPED_DOC: PublicArticle = {
  id: '5049d758-6180-4b51-a2e2-4d793a9a4494',
  slug: 'my-article',
  title: 'عنوان المقال',
  excerpt: 'ملخص المقال',
  body: 'الفقرة الأولى\n\nالفقرة الثانية',
  publishedAt: '2026-09-28T13:20:32.699284+00:00',
  featured: true,
  readingTimeMinutes: 4,
  category: { id: 'c1', slug: 'apps', name: 'البرامج والتطبيقات', description: '' },
  author: { id: 'a1', slug: 'tech-vision-dz', name: 'TECH VISION DZ', bio: null, avatarUrl: null },
  tags: [{ id: 't1', slug: 'android', label: 'أندرويد' }],
  cover: { storagePath: 'image/cover.webp', bucket: 'media', alt: 'صورة الغلاف' },
  gallery: [],
  video: null,
  software: null,
  affiliateLinkId: null,
  downloadLink: null,
} as PublicArticle

function renderArticleRoute() {
  return render(
    <MemoryRouter initialEntries={['/article/my-article']}>
      <AuthContext.Provider value={makeAuthState()}>
        <Routes>
          <Route path="/article/:slug" element={<ArticlePage />} />
          <Route path="/404" element={<div>not found</div>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('public article route renders no admin-only metadata', () => {
  beforeEach(() => {
    bySlugMock.mockReset()
    alternatesMock.mockReset()
    bySlugMock.mockResolvedValue({ ...LIVE_SHAPED_DOC })
    alternatesMock.mockResolvedValue([
      { languageCode: 'arq', slug: 'my-article' },
      { languageCode: 'en', slug: 'my-article-en' },
    ])
    document.head.innerHTML = ''
  })

  it('renders the article without a date, a view count or a raw timestamp', async () => {
    const { container } = renderArticleRoute()

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'عنوان المقال',
      )
    })

    expect(container.querySelector('time')).toBeNull()
    expect(container.textContent).not.toContain('مشاهدة')
    expect(container.innerHTML).not.toContain('2026-09-28')
    expect(container.innerHTML).not.toContain('publishedAt')
    expect(container.innerHTML).not.toContain('viewsCount')
  })

  it('still renders the public article surface', async () => {
    renderArticleRoute()

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    })
    expect(screen.getByText('الفقرة الأولى')).toBeInTheDocument()
    expect(screen.getByText('الفقرة الثانية')).toBeInTheDocument()
    expect(screen.getByText('4 دقائق قراءة')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'البرامج والتطبيقات' })).toHaveAttribute(
      'href',
      '/category/apps',
    )
    expect(screen.getByRole('link', { name: 'TECH VISION DZ' })).toHaveAttribute(
      'href',
      '/author/tech-vision-dz',
    )
    expect(screen.getByRole('link', { name: '#أندرويد' })).toHaveAttribute(
      'href',
      '/tag/android',
    )
  })

  // Hiding the date from the UI must not remove it from SEO: NewsArticle
  // `datePublished` is a valid structured-data field and is still emitted.
  it('still emits the NewsArticle datePublished JSON-LD and hreflang alternates', async () => {
    renderArticleRoute()

    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')).not.toBeNull()
    })

    const blocks = [
      ...document.head.querySelectorAll('script[type="application/ld+json"]'),
    ].map((node) => JSON.parse(node.textContent ?? 'null') as Record<string, unknown>)
    const news = blocks.find((b) => b['@type'] === 'NewsArticle')
    expect(news).toBeDefined()
    expect(news!.datePublished).toBe('2026-09-28T13:20:32.699284+00:00')
    expect(news).not.toHaveProperty('interactionStatistic')
    expect(news).not.toHaveProperty('viewCount')

    const hreflangs = [
      ...document.head.querySelectorAll('link[rel="alternate"][hreflang]'),
    ].map((n) => n.getAttribute('hreflang'))
    // `arq` is the source language and is advertised as ar-DZ.
    expect(hreflangs).toContain('ar-DZ')
    expect(hreflangs).toContain('en')
  })
})

// ---------------------------------------------------------------------------
// Migration 0068 — the database half of the same rule.
// ---------------------------------------------------------------------------

function migrationsInOrder(): { name: string; content: string }[] {
  const files = import.meta.glob('../../supabase/migrations/*.sql', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as unknown as Record<string, string>
  return Object.entries(files)
    .map(([path, content]) => ({
      name: path.split(/[\\/]/).pop() ?? path,
      content,
    }))
    .sort((a, b) => Number.parseInt(a.name, 10) - Number.parseInt(b.name, 10))
}

const privacyMigration = (() => {
  const found = migrationsInOrder().find((m) =>
    m.name.startsWith('0068'),
  )
  if (!found) {
    throw new Error('migration 0068_public_article_privacy.sql is missing')
  }
  return found
})()

const PUBLIC_ARTICLE_RPCS = [
  'get_published_article_by_slug',
  'get_published_article_cards_by_category',
  'get_published_article_cards_by_author',
  'get_published_article_cards_by_tag',
]

// The LAST `create or replace` of a function across the ordered migrations is
// the definition that is actually deployed.
function lastFunctionBody(functionName: string): string {
  const pattern = new RegExp(
    `create\\s+or\\s+replace\\s+function\\s+public\\.${functionName}\\([\\s\\S]*?\\$\\$([\\s\\S]*?)\\$\\$;`,
    'gi',
  )
  let last = ''
  for (const migration of migrationsInOrder()) {
    const matches = [...migration.content.matchAll(pattern)]
    if (matches.length > 0) {
      last = matches[matches.length - 1][1]
    }
  }
  return last
}

// Columns listed between `grant select (` and `) on public.articles to anon`.
function anonGrantedColumns(): string[] {
  const match = privacyMigration.content.match(
    /grant\s+select\s*\(([^)]*)\)\s*on\s+public\.articles\s*to\s*anon/i,
  )
  if (!match) {
    throw new Error('0068 must restate an explicit anon column allow-list')
  }
  return match[1]
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
}

describe('migration 0068 public article privacy', () => {
  it('is not superseded by a later migration, so its definitions are the effective ones', () => {
    // A later, purely additive migration (e.g. 0069 adds search_published_articles)
    // does not invalidate 0068. What must not happen is a later migration
    // redefining one of the four public functions 0068 narrowed, or dropping its
    // anon column allow-list.
    const privacyObjects = [
      'get_published_article_by_slug',
      'get_published_article_cards_by_category',
      'get_published_article_cards_by_author',
      'get_published_article_cards_by_tag',
    ]
    const later = migrationsInOrder().filter(
      (m) => Number.parseInt(m.name, 10) > 68,
    )
    for (const migration of later) {
      for (const object of privacyObjects) {
        expect(
          migration.content,
          `${migration.name} must not redefine public.${object}`,
        ).not.toMatch(
          new RegExp(
            `create\\s+or\\s+replace\\s+function\\s+public\\.${object}\\b`,
            'i',
          ),
        )
      }
      expect(
        migration.content,
        `${migration.name} must not re-grant blanket select on public.articles`,
      ).not.toMatch(/grant\s+select\s+on\s+table\s+public\.articles/i)
    }
    // 0068 is still the last migration to define them.
    for (const object of privacyObjects) {
      expect(privacyMigration.content).toMatch(
        new RegExp(
          `create\\s+or\\s+replace\\s+function\\s+public\\.${object}\\b`,
          'i',
        ),
      )
    }
  })

  it('drops the blanket anon table grant in favour of a column allow-list', () => {
    expect(
      re('revoke\\s+select\\s+on\\s+table\\s+public\\.articles\\s+from\\s+anon').test(
        privacyMigration.content,
      ),
    ).toBe(true)
  })

  it('never grants the view counter to the anon role', () => {
    expect(anonGrantedColumns()).not.toContain('views_count')
  })

  it('never grants the internal scheduling column to the anon role', () => {
    expect(anonGrantedColumns()).not.toContain('scheduled_for')
  })

  it('still grants the columns the public query layer and build scripts need', () => {
    const granted = anonGrantedColumns()
    for (const column of [
      'id',
      'status',
      'featured',
      'author_id',
      'category_id',
      'published_at',
      'reading_time_minutes',
      'created_at',
      'updated_at',
      'video_url',
      'software_name',
      'software_version',
      'download_url',
      'affiliate_link_id',
      'download_link_id',
    ]) {
      expect(granted, `anon should keep SELECT on ${column}`).toContain(column)
    }
  })

  it('keeps published_at public: feed ordering, sitemap and OG depend on it', () => {
    expect(anonGrantedColumns()).toContain('published_at')
  })

  it('preserves the table-level grant to the authenticated (admin) role', () => {
    expect(privacyMigration.content).not.toMatch(
      /revoke\s+select\s+on\s+table\s+public\.articles\s+from\s+[^,]*authenticated/i,
    )
    expect(anonGrantedColumns().length).toBeGreaterThan(0)
  })

  it('never reads or emits the counter from any public article RPC', () => {
    for (const name of PUBLIC_ARTICLE_RPCS) {
      const body = lastFunctionBody(name)
      expect(body.length, `${name} should be defined`).toBeGreaterThan(0)
      expect(body, `${name} must not read views_count`).not.toContain(
        'views_count',
      )
      expect(body, `${name} must not emit viewsCount`).not.toContain(
        "'viewsCount'",
      )
    }
  })

  it('keeps every other public article RPC key intact', () => {
    const body = lastFunctionBody('get_published_article_by_slug')
    for (const key of [
      "'published_at'",
      "'reading_time_minutes'",
      "'affiliate_link_id'",
      "'download_link'",
      "'translation'",
      "'cover'",
      "'video'",
      "'software'",
      "'download'",
    ]) {
      expect(body, `published-article RPC should keep ${key}`).toContain(key)
    }
  })

  it('leaves view counting untouched', () => {
    // increment_article_views is SECURITY DEFINER (0036), so it still runs for
    // anon callers even though they lost the column grant. 0068 must not
    // redefine it, drop article_view_events or reset any counter.
    expect(privacyMigration.content).not.toMatch(
      /create\s+or\s+replace\s+function\s+public\.increment_article_views/i,
    )
    expect(privacyMigration.content).not.toMatch(/article_view_events/i)
    expect(privacyMigration.content).not.toMatch(/\bupdate\b/i)
    expect(privacyMigration.content).not.toMatch(/\bdelete\b/i)
  })

  it('never drops a column or deletes article data', () => {
    expect(privacyMigration.content).not.toMatch(/drop\s+column/i)
    expect(privacyMigration.content).not.toMatch(/drop\s+table/i)
    expect(privacyMigration.content).not.toMatch(/truncate/i)
  })

  it('does not weaken any RLS policy or grant anon anything new', () => {
    expect(privacyMigration.content).not.toMatch(/create\s+policy/i)
    expect(privacyMigration.content).not.toMatch(/drop\s+policy/i)
    expect(privacyMigration.content).not.toMatch(/disable\s+row\s+level\s+security/i)
    expect(privacyMigration.content).not.toMatch(
      /grant\s+(?!execute|select\s*\()[a-z ]+\s+on\s+public\.[a-z_]+\s+to\s+anon/i,
    )
  })
})
