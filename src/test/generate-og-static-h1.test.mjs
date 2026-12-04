import { describe, expect, it } from 'vitest'
import {
  buildMetadata,
  renderArticleHtml,
  renderStaticH1,
  renderHomepageHtml,
  selectHomepageArticle,
  assertSpaShell,
  HOMEPAGE_H1_CLASS,
  ARTICLE_H1_CLASS,
  SITE_NAME,
} from '../../scripts/generate-og.mjs'

const ORIGIN = 'https://techvisiondz.com'
const SUPABASE_ORIGIN = 'https://cjkfpnblatwnuqfwabwm.supabase.co'

// A faithful stand-in for the built SPA shell: the managed data-seo block Vite
// copies from index.html, the Vite asset tags, and the empty #root. Anything
// that stops matching this shape must fail the build, so the fixture keeps the
// same structure the real dist/index.html has.
const SHELL = `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TECH VISION DZ</title>
    <!--
      The meta/link tags below carry the \`data-seo\` marker so the runtime SEO
      manager (src/lib/usePageMeta.ts) can rebuild this head block on each
      navigation without leaving stale or duplicate tags. They serve as the
      initial no-JS baseline.
    -->
    <meta data-seo="1" name="description" content="baseline" />
    <meta data-seo="1" property="og:site_name" content="TECH VISION DZ" />
    <script type="module" crossorigin src="/assets/index-ZxgP-dla.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/client-Js-ee99i.js">
    <link rel="stylesheet" crossorigin href="/assets/index-DlOz7lGQ.css">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`

function fakeSupabase() {
  return {
    storage: {
      from: (bucket) => ({
        getPublicUrl: (storagePath) => ({
          data: {
            publicUrl: `${SUPABASE_ORIGIN}/storage/v1/object/public/${bucket}/${storagePath}`,
          },
        }),
      }),
    },
  }
}

function makeRow(translations, media = []) {
  return {
    id: 'article-1',
    published_at: '2024-01-01T10:00:00Z',
    updated_at: '2024-01-02T10:00:00Z',
    video_url: null,
    article_translations: translations,
    article_media: media,
  }
}

function coverMedia() {
  return [
    {
      role: 'cover',
      media: {
        id: 'm1',
        type: 'image',
        mime_type: 'image/jpeg',
        width: 1200,
        height: 630,
        storage_path: 'covers/a.jpg',
        bucket: 'media',
      },
    },
  ]
}

// Every <h1>...</h1> pair in the document, with the class and text captured.
function h1Tags(html) {
  return [...html.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/gi)].map((m) => ({
    attrs: m[1],
    text: m[2],
  }))
}

describe('homepage prerender article selection', () => {
  it('chooses the newest featured article with a completed source translation', () => {
    const rows = [
      {
        id: 'older-featured',
        featured: true,
        published_at: '2024-01-01T10:00:00Z',
        article_translations: [
          { language_code: 'arq', status: 'completed', slug: 'older' },
        ],
      },
      {
        id: 'newer-other-language',
        featured: true,
        published_at: '2025-01-01T10:00:00Z',
        article_translations: [
          { language_code: 'en', status: 'completed', slug: 'newer-en' },
        ],
      },
      {
        id: 'newest-source-featured',
        featured: true,
        published_at: '2024-06-01T10:00:00Z',
        article_translations: [
          { language_code: 'arq', status: 'completed', slug: 'newest' },
        ],
      },
    ]

    expect(selectHomepageArticle(rows)?.id).toBe('newest-source-featured')
  })

  it('falls back to the newest source article when none are featured', () => {
    const rows = [
      {
        id: 'older-source',
        featured: false,
        published_at: '2024-01-01T10:00:00Z',
        article_translations: [
          { language_code: 'arq', status: 'completed', slug: 'older' },
        ],
      },
      {
        id: 'newer-source',
        featured: false,
        published_at: '2024-06-01T10:00:00Z',
        article_translations: [
          { language_code: 'arq', status: 'completed', slug: 'newer' },
        ],
      },
    ]

    expect(selectHomepageArticle(rows)?.id).toBe('newer-source')
    expect(
      selectHomepageArticle([
        {
          id: 'no-source-translation',
          featured: true,
          published_at: '2025-01-01T10:00:00Z',
          article_translations: [
            { language_code: 'en', status: 'completed', slug: 'english' },
          ],
        },
      ]),
    ).toBeNull()
  })
})

describe('static <h1> — homepage', () => {
  it('emits one absolute root canonical and matching og:url', () => {
    const shellWithStaleUrls = SHELL.replace(
      '</title>',
      '</title>\n' +
        `    <link rel="canonical" data-seo="1" href="https://old.example/" />\n` +
        `    <meta data-seo="1" property="og:url" content="https://old.example/" />\n`,
    )
    const html = renderHomepageHtml(shellWithStaleUrls, null, ORIGIN)
    const canonicals = html.match(/<link\b[^>]*\brel="canonical"[^>]*>/g) ?? []
    const ogUrls = html.match(/<meta\b[^>]*\bproperty="og:url"[^>]*>/g) ?? []

    expect(canonicals).toHaveLength(1)
    expect(ogUrls).toHaveLength(1)
    expect(canonicals[0]).toContain(`href="${ORIGIN}/"`)
    expect(ogUrls[0]).toContain(`content="${ORIGIN}/"`)
    expect(html).toContain('<title>TECH VISION DZ</title>')
    expect(html).toContain('name="description" content="baseline"')
  })

  it('prerenders a discoverable eager LCP hero and preload', () => {
    const meta = {
      canonical: `${ORIGIN}/article/slug-1/`,
      image: `${SUPABASE_ORIGIN}/storage/v1/object/public/media/covers/a.jpg`,
      h1: 'Homepage lead',
      excerpt: 'Homepage editorial excerpt',
      authorName: 'Author',
      authorSlug: 'author',
      categoryName: 'Category',
      categorySlug: 'category',
      readingTimeMinutes: 0,
    }
    const html = renderHomepageHtml(SHELL, meta)
    expect(html).toContain('rel="preload" as="image"')
    expect(html).toContain('fetchpriority="high"')
    expect(html).toContain('class="article-card__image"')
    expect(html).toContain('loading="eager" fetchpriority="high"')
    expect(html).toContain('Homepage lead')
    expect(html).toContain('Homepage editorial excerpt')
    expect(html).toContain('id="home-hero-data"')
    expect(html).toContain('0 دقائق قراءة')
    expect(html).not.toContain('<button')
  })
  it('replaces its own hero, payload, and preload when rerun', () => {
    const meta = {
      canonical: `${ORIGIN}/article/slug-1/`,
      image: `${SUPABASE_ORIGIN}/storage/v1/object/public/media/covers/a.jpg`,
      h1: 'Homepage lead',
      excerpt: 'Homepage editorial excerpt',
    }
    const generated = renderHomepageHtml(SHELL, meta)

    expect(renderHomepageHtml(generated, meta)).toBe(generated)
  })

  it('keeps homepage canonical and og:url idempotent when rerun', () => {
    const generated = renderHomepageHtml(SHELL, null, ORIGIN)

    expect(renderHomepageHtml(generated, null, ORIGIN)).toBe(generated)
  })

  it('injects exactly one <h1> inside the existing #root', () => {
    const html = renderStaticH1(SHELL, SITE_NAME, HOMEPAGE_H1_CLASS)
    const h1s = h1Tags(html)
    expect(h1s).toHaveLength(1)
    expect(h1s[0].text).toBe(SITE_NAME)
    expect(html).toContain(`<div id="root"><h1 class="${HOMEPAGE_H1_CLASS}"`)
    expect(html).toContain('</h1></div>')
  })

  it('leaves exactly one #root and does not nest a second container', () => {
    const html = renderStaticH1(SHELL, SITE_NAME, HOMEPAGE_H1_CLASS)
    expect(html.match(/<div id="root">/g)).toHaveLength(1)
    expect(html.match(/<body>/g)).toHaveLength(1)
  })

  it('keeps the Vite asset tags so the app still boots', () => {
    const html = renderStaticH1(SHELL, SITE_NAME, HOMEPAGE_H1_CLASS)
    expect(() => assertSpaShell(html)).not.toThrow()
    expect(html).toMatch(/<script\b[^>]*\btype="module"/)
    expect(html).toContain('rel="modulepreload"')
    expect(html).toContain('rel="stylesheet"')
  })

  it('is idempotent — a second run does not stack a second <h1>', () => {
    const once = renderStaticH1(SHELL, SITE_NAME, HOMEPAGE_H1_CLASS)
    const twice = renderStaticH1(once, SITE_NAME, HOMEPAGE_H1_CLASS)
    expect(h1Tags(twice)).toHaveLength(1)
    expect(twice).toBe(once)
  })

  it('escapes a site name containing markup instead of injecting it', () => {
    const html = renderStaticH1(SHELL, 'A & B <script>', HOMEPAGE_H1_CLASS)
    expect(html).toContain('A &amp; B &lt;script&gt;')
    expect(html.match(/<script\b/gi)).toHaveLength(1) // only the Vite module script
  })

  it('fails loudly when the #root insertion point is missing', () => {
    const withoutRoot = SHELL.replace('<div id="root"></div>', '<div id="app"></div>')
    expect(() => renderStaticH1(withoutRoot, SITE_NAME, HOMEPAGE_H1_CLASS)).toThrow(
      /could not locate the empty <div id="root"><\/div> insertion point/,
    )
  })

  it('fails loudly on an empty heading rather than shipping an empty <h1>', () => {
    expect(() => renderStaticH1(SHELL, '   ', HOMEPAGE_H1_CLASS)).toThrow(
      /static <h1> text is empty/,
    )
  })
})

describe('static <h1> — article pages', () => {
  const translations = [
    {
      language_code: 'arq',
      status: 'completed',
      title: 'العنوان بالدراجية',
      slug: 'slug-1',
      excerpt: 'ملخص',
      body: 'نص',
      seo_title: '',
      meta_description: '',
    },
    {
      language_code: 'en',
      status: 'completed',
      title: 'English headline',
      slug: 'slug-1-en',
      excerpt: 'summary',
      body: 'body',
      seo_title: '',
      meta_description: '',
    },
    {
      language_code: 'fr',
      status: 'completed',
      title: 'Titre français',
      slug: 'slug-1-fr',
      excerpt: 'résumé',
      body: 'corps',
      seo_title: '',
      meta_description: '',
    },
  ]

  it('uses the article title, so no generic heading is shared across pages', () => {
    const row = makeRow(translations, coverMedia())
    const seen = new Set()
    for (const code of ['arq', 'en', 'fr']) {
      const meta = buildMetadata(row, code, ORIGIN, fakeSupabase())
      const html = renderArticleHtml(SHELL, meta)
      const h1s = h1Tags(html)
      expect(h1s).toHaveLength(1)
      expect(h1s[0].attrs).toContain(`class="${ARTICLE_H1_CLASS}"`)
      seen.add(h1s[0].text)
    }
    // Three distinct pages, three distinct headings.
    expect(seen.size).toBe(3)
  })

  it('gives each locale the heading from its own translation', () => {
    const row = makeRow(translations, coverMedia())
    const expected = {
      arq: 'العنوان بالدراجية',
      en: 'English headline',
      fr: 'Titre français',
    }
    for (const [code, text] of Object.entries(expected)) {
      const html = renderArticleHtml(SHELL, buildMetadata(row, code, ORIGIN, fakeSupabase()))
      expect(h1Tags(html)[0].text).toBe(text)
    }
  })

  it('matches the <h1> React renders, not the seo_title override', () => {
    const row = makeRow(
      [
        { ...translations[0], seo_title: 'A totally different SEO title' },
        translations[1],
      ],
      coverMedia(),
    )
    const meta = buildMetadata(row, 'arq', ORIGIN, fakeSupabase())
    const html = renderArticleHtml(SHELL, meta)
    // og:title keeps using the SEO override; the <h1> keeps the real title.
    expect(html).toContain('property="og:title" content="A totally different SEO title"')
    expect(h1Tags(html)[0].text).toBe('العنوان بالدراجية')
  })

  it('keeps exactly one <h1> when two languages share a slug', () => {
    const row = makeRow(
      [
        translations[0],
        { ...translations[1], slug: 'slug-1' },
      ],
      coverMedia(),
    )
    for (const code of ['arq', 'en']) {
      const html = renderArticleHtml(SHELL, buildMetadata(row, code, ORIGIN, fakeSupabase()))
      expect(h1Tags(html)).toHaveLength(1)
    }
  })

  it('preserves the existing article metadata alongside the new <h1>', () => {
    const meta = buildMetadata(makeRow(translations, coverMedia()), 'en', ORIGIN, fakeSupabase())
    const html = renderArticleHtml(SHELL, meta)
    expect(html).toContain('<title>English headline | TECH VISION DZ</title>')
    expect(html).toContain(`rel="canonical" data-seo="1" href="${ORIGIN}/en/article/slug-1-en/"`)
    expect(html).toContain('property="og:type" content="article"')
    expect(html).toContain('property="og:title" content="English headline"')
    expect(html).toContain('property="og:url"')
    expect(html).toContain('property="og:image"')
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
    expect(html).toContain('hreflang="x-default"')
    expect(html).toContain('name="article:published_time"'.replace('name=', 'property='))
    expect(html).toMatch(/<html lang="en" dir="ltr">/)
    // The baseline data-seo description is replaced, not duplicated.
    expect(html.match(/name="description"/g)).toHaveLength(1)
  })

  it('does not strip the homepage heading when rendering an article', () => {
    // A baseline that was already given a homepage <h1> by a previous run.
    const alreadyPrerendered = renderStaticH1(SHELL, SITE_NAME, HOMEPAGE_H1_CLASS)
    const meta = buildMetadata(makeRow(translations, coverMedia()), 'arq', ORIGIN, fakeSupabase())
    const html = renderArticleHtml(alreadyPrerendered, meta)
    const h1s = h1Tags(html)
    expect(h1s).toHaveLength(1)
    expect(h1s[0].text).toBe('العنوان بالدراجية')
  })
})
