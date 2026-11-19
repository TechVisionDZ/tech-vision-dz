import { describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: {
    storage: {
      from: (bucket: string) => ({
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://cjkfpnblatwnuqfwabwm.supabase.co/storage/v1/object/public/${bucket}/${path}` },
        }),
      }),
    },
  },
}))
import { formatDate } from '../lib/format'
import { coverPlaceholderUrl } from '../lib/coverPlaceholder'
import {
  DEFAULT_LANGUAGE,
  TARGET_LANGUAGES,
  isSupportedLanguage,
  resolveLanguage,
  seoLanguageCode,
  ogLocaleCode,
  htmlDir,
  htmlLang,
  isSourceLanguage,
  languageDisplayName,
} from '../lib/locale'
import { articleUrl, articleLanguageUrl, getSiteOrigin } from '../lib/origin'
import {
  mapPublicArticle,
  mapPublicAuthor,
  mapPublicCategory,
} from '../lib/supabase/mappers'
import type {
  PublicArticle,
  PublicAuthor,
  PublicCategory,
} from '../lib/supabase/types'

describe('formatDate', () => {
  it('formats an ISO date as an Arabic date', () => {
    const out = formatDate('2026-08-25T09:00:00Z')
    expect(out).toMatch(/٢٠٢٦|2026/)
  })

  it('handles a full ISO datetime', () => {
    expect(formatDate('2026-01-02T03:04:05Z')).toContain('جانفي')
  })
})

describe('coverPlaceholderUrl', () => {
  it('produces a deterministic local data URI', () => {
    const uri = coverPlaceholderUrl()
    expect(uri.startsWith('data:image/svg+xml,')).toBe(true)
    // Local placeholder — must not be a remote image host reference.
    expect(uri).not.toContain('picsum')
    expect(decodeURIComponent(uri)).toContain('xmlns=')
  })

  it('embeds the seed', () => {
    const uri = coverPlaceholderUrl('my-slug')
    expect(decodeURIComponent(uri)).toContain('my-slug')
  })

  it('is stable for the same seed', () => {
    expect(coverPlaceholderUrl('x')).toBe(coverPlaceholderUrl('x'))
  })

  it('keeps the brand fill a real colour after one decode', () => {
    // A pre-encoded '%23' survives as '%236366f1', an invalid paint that renders
    // the cover black instead of indigo.
    const svg = decodeURIComponent(coverPlaceholderUrl('x'))
    expect(svg).toContain("fill='#6366f1'")
  })

  it('escapes and shortens a long article slug', () => {
    const slug = 'a-very-long-article-slug-that-would-run-off-the-canvas-and-break'
    const svg = decodeURIComponent(coverPlaceholderUrl(slug))
    expect(svg).not.toContain(slug)
    expect(svg).toContain('…')
    expect(decodeURIComponent(coverPlaceholderUrl('x&y<z'))).toContain('x&amp;y&lt;z')
  })
})

describe('locale', () => {
  it('exposes Algerian Darija as the default source language', () => {
    expect(DEFAULT_LANGUAGE).toBe('arq')
    expect(isSourceLanguage('arq')).toBe(true)
    expect(isSourceLanguage('ar')).toBe(false)
  })

  it('recognizes all supported languages only', () => {
    expect(TARGET_LANGUAGES).toEqual(['ar', 'en', 'fr', 'ru'])
    expect(isSupportedLanguage('arq')).toBe(true)
    expect(isSupportedLanguage('ar')).toBe(true)
    expect(isSupportedLanguage('en')).toBe(true)
    expect(isSupportedLanguage('fr')).toBe(true)
    expect(isSupportedLanguage('ru')).toBe(true)
    expect(isSupportedLanguage('de')).toBe(false)
  })

  it('maps DB language codes to valid SEO/social codes', () => {
    expect(seoLanguageCode('arq')).toBe('ar-DZ')
    expect(seoLanguageCode('ar')).toBe('ar')
    expect(seoLanguageCode('ru')).toBe('ru')
    expect(ogLocaleCode('arq')).toBe('ar_DZ')
    expect(ogLocaleCode('en')).toBe('en_US')
    expect(ogLocaleCode('fr')).toBe('fr_FR')
    expect(ogLocaleCode('ru')).toBe('ru_RU')
  })

  it('derives html lang and direction per language', () => {
    expect(htmlLang('arq')).toBe('ar-DZ')
    expect(htmlDir('arq')).toBe('rtl')
    expect(htmlDir('ar')).toBe('rtl')
    expect(htmlDir('en')).toBe('ltr')
    expect(htmlDir('fr')).toBe('ltr')
    expect(htmlLang('ru')).toBe('ru')
    expect(htmlDir('ru')).toBe('ltr')
  })

  it('provides localized display names', () => {
    expect(languageDisplayName('arq')).toBe('الدارجة الجزائرية')
    expect(languageDisplayName('en')).toBe('English')
    expect(languageDisplayName('fr')).toBe('Français')
    expect(languageDisplayName('ru')).toBe('Русский')
  })

  it('resolves a supported ?lang= value', () => {
    expect(resolveLanguage('ar')).toBe('ar')
    expect(resolveLanguage('fr')).toBe('fr')
    expect(resolveLanguage('ru')).toBe('ru')
  })

  it('falls back to the default for unknown/empty values', () => {
    expect(resolveLanguage(null)).toBe('arq')
    expect(resolveLanguage('xyz')).toBe('arq')
  })
})

describe('origin helpers', () => {
  // In the jsdom test environment `window.location.origin` exists but is a
  // generic URL; the shared helper must always return a well-formed article
  // URL and never throw outside a browser context.
  it('getSiteOrigin returns a string', () => {
    expect(typeof getSiteOrigin()).toBe('string')
  })

  it('articleUrl embeds the slug with a trailing slash', () => {
    expect(articleUrl('hello-world').endsWith('/article/hello-world/')).toBe(
      true,
    )
    expect(articleUrl('hello-world').endsWith('/article/hello-world')).toBe(
      false,
    )
  })

  it('keeps the source language on the unprefixed trailing-slash URL', () => {
    expect(
      articleLanguageUrl('arq', 'hello-world').endsWith(
        '/article/hello-world/',
      ),
    ).toBe(true)
  })

  it('prefixes target languages with trailing-slash URLs', () => {
    expect(
      articleLanguageUrl('en', 'hello-world').endsWith('/en/article/hello-world/'),
    ).toBe(true)
    expect(
      articleLanguageUrl('ar', 'hello-world').endsWith('/ar/article/hello-world/'),
    ).toBe(true)
    expect(
      articleLanguageUrl('fr', 'hello-world').endsWith('/fr/article/hello-world/'),
    ).toBe(true)
    expect(
      articleLanguageUrl('ru', 'hello-world').endsWith('/ru/article/hello-world/'),
    ).toBe(true)
    expect(articleLanguageUrl('fr', 'hello-world')).not.toContain(
      '/fr/article/hello-icon',
    )
  })

  it('never emits the no-slash article URL form', () => {
    expect(articleUrl('hello-world').endsWith('/article/hello-world')).toBe(
      false,
    )
    expect(
      articleLanguageUrl('arq', 'hello-world').endsWith('/article/hello-world'),
    ).toBe(false)
    expect(
      articleLanguageUrl('en', 'hello-world').endsWith('/en/article/hello-world'),
    ).toBe(false)
  })
})

describe('public mappers', () => {
  const category: PublicCategory = {
    id: 'c1',
    slug: 'ai',
    name: 'الذكاء الاصطناعي',
    description: 'وصف',
  }

  const author: PublicAuthor = {
    id: 'a1',
    slug: 'amin',
    name: 'أمين',
    avatarUrl: 'avatar.png',
    bio: 'سيرة',
  }

  const article: PublicArticle = {
    id: 'art1',
    slug: 'algiers-ai-hub',
    title: 'عنوان',
    excerpt: 'ملخص',
    body: 'فقرة أولى\n\nفقرة ثانية',
    publishedAt: '2026-08-25T09:00:00Z',
    featured: true,
    readingTimeMinutes: 6,
    category,
    author,
    tags: [{ id: 't1', slug: 'ai', label: 'AI' }],
    cover: null,
    gallery: [],
    affiliateLinkId: null,
    downloadLink: null,
  }

  it('maps a category', () => {
    const out = mapPublicCategory(category)
    expect(out).toEqual({ slug: 'ai', name: 'الذكاء الاصطناعي', description: 'وصف' })
  })

  it('maps an author with defaults for role and missing avatar', () => {
    const out = mapPublicAuthor(author)
    expect(out.slug).toBe('amin')
    expect(out.name).toBe('أمين')
    expect(out.role).toBe('')
    expect(out.avatarUrl).toBe('avatar.png')
  })

  it('maps an article body to paragraphs', () => {
    const out = mapPublicArticle(article)
    expect(out.content).toEqual(['فقرة أولى', 'فقرة ثانية'])
    expect(out.tagLinks).toEqual([{ slug: 'ai', label: 'AI' }])
  })

  it('never carries view statistics into the public article shape', () => {
    expect(mapPublicArticle(article)).not.toHaveProperty('viewsCount')
  })

  it('provides a local placeholder when no cover exists', () => {
    const out = mapPublicArticle(article)
    expect(out.coverImage.startsWith('data:image/svg+xml,')).toBe(true)
  })

  it('maps an empty gallery to an empty array', () => {
    const out = mapPublicArticle(article)
    expect(out.gallery).toEqual([])
  })

  it('maps multiple gallery images in order', () => {
    const withGallery: PublicArticle = {
      ...article,
      gallery: [
        { storagePath: 'img/first.jpg', bucket: 'media', alt: 'الأولى' },
        { storagePath: 'img/second.jpg', bucket: 'media', alt: null },
        { storagePath: 'img/third.jpg', bucket: 'media', alt: 'الثالثة' },
      ],
    }
    const out = mapPublicArticle(withGallery)
    expect(out.gallery).toBeDefined()
    expect(out.gallery).toHaveLength(3)
    expect(out.gallery![0]).toContain('first.jpg')
    expect(out.gallery![1]).toContain('second.jpg')
    expect(out.gallery![2]).toContain('third.jpg')
  })

  it('keeps the cover independent of the gallery', () => {
    const withGallery: PublicArticle = {
      ...article,
      cover: { storagePath: 'img/cover.jpg', bucket: 'media', alt: 'الغلاف' },
      gallery: [
        { storagePath: 'img/first.jpg', bucket: 'media', alt: null },
      ],
    }
    const out = mapPublicArticle(withGallery)
    expect(out.coverImage).toContain('cover.jpg')
    expect(out.coverImage).not.toContain('first.jpg')
    expect(out.gallery).toHaveLength(1)
    expect(out.gallery![0]).toContain('first.jpg')
    expect(out.gallery![0]).not.toContain('cover.jpg')
  })

  it('keeps the video independent of the gallery', () => {
    const videoArticle: PublicArticle = {
      ...article,
      video: { kind: 'upload', storagePath: 'vid/clip.mp4', bucket: 'media' },
      gallery: [{ storagePath: 'img/shot.jpg', bucket: 'media', alt: null }],
    }
    const out = mapPublicArticle(videoArticle)
    expect(out.video?.kind).toBe('upload')
    expect(out.video && 'storagePath' in out.video).toBe(true)
    expect(out.gallery).toHaveLength(1)
  })

  it('does not crash on missing relations', () => {
    const sparse: PublicArticle = {
      ...article,
      category: null,
      author: null,
      tags: [],
    }
    const out = mapPublicArticle(sparse)
    expect(out.category.name).toBe('')
    expect(out.author.name).toBe('')
  })

  it('carries the per-translation SEO fields into the public Article', () => {
    const out = mapPublicArticle({
      ...article,
      seoTitle: 'عنوان SEO المحسّن',
      metaDescription: 'وصف SEO مخصّص للمقال',
    })
    expect(out.seoTitle).toBe('عنوان SEO المحسّن')
    expect(out.metaDescription).toBe('وصف SEO مخصّص للمقال')
  })

  it('normalizes absent SEO fields to null on the public Article', () => {
    // The shared `article` fixture predates the SEO fields, so it exercises the
    // "source has nothing" path: the Article must expose null, not undefined.
    const out = mapPublicArticle(article)
    expect(out.seoTitle).toBeNull()
    expect(out.metaDescription).toBeNull()
  })
})