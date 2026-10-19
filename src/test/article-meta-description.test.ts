import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  META_DESCRIPTION_MAX_LENGTH,
  pickArticleDescription,
} from '../lib/seo'

// ---------------------------------------------------------------------------
// Runtime article description resolution (src/lib/seo.ts pickArticleDescription)
// is the hydration-time counterpart of the build-time prerenderer's
// pickDescription in scripts/generate-og.mjs. Both must resolve the SAME
// description for a given article, otherwise the served HTML head and the
// head Google sees after executing JS would disagree.
//
// Priority chain: meta_description -> excerpt -> body -> (site description).
// The final site-wide fallback is owned by usePageMeta (settings.description)
// / SITE_DESCRIPTION in the prerenderer, so this helper returns null for
// "nothing to say" and the caller applies the fallback.
// ---------------------------------------------------------------------------

describe('pickArticleDescription priority', () => {
  it('prefers meta_description over excerpt and body', () => {
    expect(
      pickArticleDescription({
        metaDescription: 'وصف SEO',
        excerpt: 'مقدمة المقال',
        body: '<p>نص المقال كامل</p>',
      }),
    ).toBe('وصف SEO')
  })

  it('falls back to excerpt when meta_description is missing or blank', () => {
    expect(
      pickArticleDescription({
        metaDescription: null,
        excerpt: 'مقدمة المقال',
        body: 'نص المقال',
      }),
    ).toBe('مقدمة المقال')

    expect(
      pickArticleDescription({
        metaDescription: '   ',
        excerpt: 'مقدمة المقال',
        body: 'نص المقال',
      }),
    ).toBe('مقدمة المقال')
  })

  it('falls back to the article body when both SEO fields are empty', () => {
    expect(
      pickArticleDescription({
        metaDescription: '',
        excerpt: null,
        body: 'أول فقرة من المقال',
      }),
    ).toBe('أول فقرة من المقال')
  })

  it('returns null when every source is empty, leaving the site description in charge', () => {
    expect(
      pickArticleDescription({ metaDescription: null, excerpt: null, body: null }),
    ).toBeNull()

    expect(
      pickArticleDescription({
        metaDescription: '<p></p>',
        excerpt: '   ',
        body: '',
      }),
    ).toBeNull()
  })

  it('treats HTML-only content as empty', () => {
    expect(pickArticleDescription({ body: '<div><br/></div>' })).toBeNull()
  })
})

describe('pickArticleDescription text cleaning', () => {
  it('strips HTML tags from every source', () => {
    expect(
      pickArticleDescription({
        body: '<p>مرحبا <strong>بالعالم</strong></p><p>فقرة ثانية</p>',
      }),
    ).toBe('مرحبا بالعالم فقرة ثانية')

    expect(
      pickArticleDescription({
        metaDescription: '<span>وصف</span> <em>مهم</em>',
      }),
    ).toBe('وصف مهم')
  })

  it('collapses whitespace runs and newlines into single spaces', () => {
    expect(
      pickArticleDescription({ excerpt: 'سطر\n\n\t  جديد   هنا ' }),
    ).toBe('سطر جديد هنا')
  })

  it('does not decode HTML entities (matches the prerenderer)', () => {
    expect(pickArticleDescription({ excerpt: 'A &amp; B' })).toBe('A &amp; B')
  })
})

describe('pickArticleDescription truncation', () => {
  it(`caps the description at ${META_DESCRIPTION_MAX_LENGTH} characters with an ellipsis`, () => {
    const long = 'ا'.repeat(300)
    const result = pickArticleDescription({ body: long })
    expect(result).toBe(`${'ا'.repeat(META_DESCRIPTION_MAX_LENGTH - 1)}…`)
    expect(result?.length).toBe(META_DESCRIPTION_MAX_LENGTH)
    expect(result?.endsWith('…')).toBe(true)
  })

  it('keeps descriptions that already fit unchanged (no ellipsis)', () => {
    const exact = 'ب'.repeat(META_DESCRIPTION_MAX_LENGTH)
    expect(pickArticleDescription({ excerpt: exact })).toBe(exact)
  })

  it('trims trailing separators before appending the ellipsis', () => {
    const result = pickArticleDescription({
      body: `${'ج'.repeat(META_DESCRIPTION_MAX_LENGTH - 4)}——— ${'ح'.repeat(50)}`,
    })
    expect(result).toBe(`${'ج'.repeat(META_DESCRIPTION_MAX_LENGTH - 4)}…`)
  })

  it('applies the cap to meta_description as well, like the prerenderer', () => {
    const long = 'د'.repeat(400)
    expect(pickArticleDescription({ metaDescription: long })?.length).toBe(
      META_DESCRIPTION_MAX_LENGTH,
    )
  })
})

describe('parity with the build-time prerenderer (scripts/generate-og.mjs)', () => {
  // The script is plain Node ESM and is executed directly at build time; the
  // test only READS its source to guard the shared contract. It never imports
  // or runs the build/prerender step.
  const ogSource = readFileSync(
    resolve(process.cwd(), 'scripts/generate-og.mjs'),
    'utf8',
  )

  it('uses the same description preference chain', () => {
    const metaIndex = ogSource.indexOf('cleanDescription(translation?.meta_description)')
    const excerptIndex = ogSource.indexOf('cleanDescription(translation?.excerpt)')
    const bodyIndex = ogSource.indexOf('cleanDescription(translation?.body)')

    expect(metaIndex).toBeGreaterThan(-1)
    expect(excerptIndex).toBeGreaterThan(-1)
    expect(bodyIndex).toBeGreaterThan(-1)
    expect(metaIndex).toBeLessThan(excerptIndex)
    expect(excerptIndex).toBeLessThan(bodyIndex)
  })

  it('uses the same 160-character cap', () => {
    expect(META_DESCRIPTION_MAX_LENGTH).toBe(160)
    expect(ogSource).toContain('OG_DESCRIPTION_MAX_LENGTH = 160')
  })

  it('strips HTML with the exact tag regex and the literal-space replacement argument', () => {
    expect(ogSource).toContain('const HTML_TAG_RE = /<[^>]*>/g')
    // The replacement argument is the part that must not drift. Stripping tags
    // to '' instead of ' ' would glue adjacent text nodes together
    // ('<p>أ</p><p>ب</p>' -> 'أب') and resolve a different description than the
    // runtime helper (see the "strips HTML tags from every source" test above).
    expect(ogSource).toContain(".replace(HTML_TAG_RE, ' ')")
  })

  it('collapses whitespace and truncates with the same primitives', () => {
    expect(ogSource).toContain('const WHITESPACE_RE = /\\s+/g')
    expect(ogSource).toContain(".replace(WHITESPACE_RE, ' ')")
    expect(ogSource).toContain('text.slice(0, maxLength - 1)')
    expect(ogSource).toContain('${cut.trim()}…')
  })
})
