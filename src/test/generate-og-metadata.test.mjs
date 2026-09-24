import { describe, expect, it } from 'vitest'
import {
  buildMetadata,
  buildSeoBlock,
  buildRedirectsFile,
  isUrlSafeSlug,
  canUseSlugAsDir,
  articlePath,
} from '../../scripts/generate-og.mjs'
import { buildXml } from '../../scripts/generate-sitemap.mjs'

const ORIGIN = 'https://techvisiondz.com'
const SUPABASE_ORIGIN = 'https://cjkfpnblatwnuqfwabwm.supabase.co'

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

function makeRow({ videoUrl = null, media = [] } = {}) {
  return {
    id: 'article-1',
    published_at: '2024-01-01T10:00:00Z',
    updated_at: '2024-01-02T10:00:00Z',
    video_url: videoUrl,
    article_translations: [
      {
        language_code: 'arq',
        status: 'completed',
        title: 'عنوان',
        slug: 'slug-1',
        excerpt: 'ملخص المقال',
        body: 'نص',
        seo_title: '',
        meta_description: '',
      },
    ],
    article_media: media,
  }
}

function coverMedia(storagePath = 'covers/a.jpg') {
  return [
    {
      role: 'cover',
      media: {
        id: 'm1',
        type: 'image',
        mime_type: 'image/jpeg',
        width: 1200,
        height: 630,
        storage_path: storagePath,
        bucket: 'media',
      },
    },
  ]
}

function videoMedia(storagePath = 'videos/v.mp4', mime = 'video/mp4') {
  return [
    {
      role: 'video',
      media: {
        id: 'v1',
        type: 'video',
        mime_type: mime,
        width: null,
        height: null,
        storage_path: storagePath,
        bucket: 'media',
      },
    },
  ]
}

describe('buildMetadata image/video resolution', () => {
  it('uses the cover image when present (absolute https)', () => {
    const meta = buildMetadata(makeRow({ media: coverMedia() }), 'arq', ORIGIN, fakeSupabase())
    expect(meta.ok).toBe(true)
    expect(meta.image).toBe(
      `${SUPABASE_ORIGIN}/storage/v1/object/public/media/covers/a.jpg`,
    )
    expect(meta.imageType).toBe('image/jpeg')
    expect(meta.image.startsWith('https://')).toBe(true)
    expect(meta.cover.fallbackReason).toBeNull()
    expect(meta.cover.fallbackKind).toBeNull()
  })

  it('falls back to the site logo when there is neither cover nor video', () => {
    const meta = buildMetadata(makeRow(), 'arq', ORIGIN, fakeSupabase())
    expect(meta.ok).toBe(true)
    expect(meta.image).toBe(`${ORIGIN}/favicon.png`)
    expect(meta.cover.fallbackKind).toBe('logo')
    expect(meta.cover.fallbackReason).toContain('no cover media')
  })

  it('uses a deterministic YouTube thumbnail for a video embed without cover', () => {
    const meta = buildMetadata(
      makeRow({ videoUrl: 'https://www.youtube.com/watch?v=abc123XYZ' }),
      'arq',
      ORIGIN,
      fakeSupabase(),
    )
    expect(meta.image).toBe('https://img.youtube.com/vi/abc123XYZ/maxresdefault.jpg')
    expect(meta.imageType).toBe('image/jpeg')
    expect(meta.cover.fallbackKind).toBe('video-thumbnail')
    expect(meta.video.url).toBe('https://www.youtube.com/embed/abc123XYZ')
    expect(meta.video.type).toBe('text/html')
  })

  it('keeps the cover image when the article also has an embedded video', () => {
    const meta = buildMetadata(
      makeRow({
        videoUrl: 'https://www.youtube.com/watch?v=abc123XYZ',
        media: coverMedia(),
      }),
      'arq',
      ORIGIN,
      fakeSupabase(),
    )
    expect(meta.image).toContain('/covers/a.jpg')
    expect(meta.cover.fallbackReason).toBeNull()
  })

  it('emits og:video for an uploaded role="video" media row', () => {
    const meta = buildMetadata(
      makeRow({ media: videoMedia() }),
      'arq',
      ORIGIN,
      fakeSupabase(),
    )
    expect(meta.ok).toBe(true)
    expect(meta.video.url).toBe(
      `${SUPABASE_ORIGIN}/storage/v1/object/public/media/videos/v.mp4`,
    )
    expect(meta.video.type).toBe('video/mp4')
    expect(meta.cover.fallbackKind).toBe('logo')
  })

  it('stays on the logo when only a video upload exists (no cover, no thumbnail)', () => {
    const meta = buildMetadata(
      makeRow({ media: videoMedia() }),
      'arq',
      ORIGIN,
      fakeSupabase(),
    )
    expect(meta.image).toBe(`${ORIGIN}/favicon.png`)
  })
})

describe('buildMetadata canonical / metadata', () => {
  it('emits trailing-slash canonical + og:url pointing at the exact URL', () => {
    const meta = buildMetadata(
      makeRow({ media: coverMedia() }),
      'arq',
      ORIGIN,
      fakeSupabase(),
    )
    expect(meta.canonical).toBe(`${ORIGIN}/article/slug-1/`)
    expect(meta.pageUrl).toBe(`${ORIGIN}/article/slug-1/`)
  })

  it('emits twitter tags and video tags in buildSeoBlock', () => {
    const meta = buildMetadata(
      makeRow({
        videoUrl: 'https://www.youtube.com/watch?v=abc123XYZ',
        media: coverMedia(),
      }),
      'arq',
      ORIGIN,
      fakeSupabase(),
    )
    const html = buildSeoBlock(meta)
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
    expect(html).toContain('name="twitter:title"')
    expect(html).toContain('name="twitter:description"')
    expect(html).toContain('name="twitter:image"')
    expect(html).toContain('content="https://www.youtube.com/embed/abc123XYZ"')
    expect(html).toContain('property="og:video:type" content="text/html"')
    expect(html).toContain('rel="canonical"')
  })

  it('emits no og:video tags when the article has no video', () => {
    const meta = buildMetadata(
      makeRow({ media: coverMedia() }),
      'arq',
      ORIGIN,
      fakeSupabase(),
    )
    const html = buildSeoBlock(meta)
    expect(html).not.toContain('property="og:video"')
  })
})

describe('long slugs (> 250 UTF-8 bytes) — FIX #1', () => {
  const longSlug = 'م'.repeat(130)

  it('isUrlSafeSlug accepts it, canUseSlugAsDir rejects it', () => {
    expect(Buffer.byteLength(longSlug, 'utf8')).toBeGreaterThan(250)
    expect(isUrlSafeSlug(longSlug)).toBe(true)
    expect(canUseSlugAsDir(longSlug)).toBe(false)
  })

  it('buildMetadata keeps the article (no skip) and maps to a hashed dir', () => {
    const row = makeRow()
    row.article_translations[0].slug = longSlug
    const meta = buildMetadata(row, 'arq', ORIGIN, fakeSupabase())
    expect(meta.ok).toBe(true)
    expect(meta.canonical).toBe(`${ORIGIN}/article/${longSlug}/`)
    expect(meta.storageDir).toMatch(/^\/_og\/[0-9a-f]{64}\/$/)
    expect(meta.redirect).toBeTruthy()
    expect(meta.redirect.code).toBe(200)
    expect(meta.redirect.from).toBe(`/article/${encodeURIComponent(longSlug)}/`)
    expect(meta.redirect.to).toBe(meta.storageDir)
  })

  it('keeps the public URL byte-identical between canonical and sitemap', () => {
    const row = makeRow()
    row.article_translations[0].slug = longSlug
    const meta = buildMetadata(row, 'arq', ORIGIN, fakeSupabase())
    expect(articlePath(meta.languageCode, meta.slug)).toBe(`/article/${longSlug}/`)
    const xml = buildXml(ORIGIN, [
      { path: `/article/${longSlug}/`, changefreq: 'daily', priority: '0.9' },
    ])
    expect(xml).toContain(`<loc>${ORIGIN}/article/${longSlug}/</loc>`)
  })

  it('writes a well-formed _redirects entry', () => {
    const text = buildRedirectsFile([
      { from: `/article/${encodeURIComponent(longSlug)}/`, to: '/_og/<hash>/', code: 200 },
    ])
    expect(text).toContain(`/article/${encodeURIComponent(longSlug)}/ /_og/<hash>/ 200`)
  })
})