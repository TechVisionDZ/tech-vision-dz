import { describe, expect, it } from 'vitest'
import {
  articlePath as ogArticlePath,
  buildSeoBlock,
} from '../../scripts/generate-og.mjs'
import {
  articlePath as sitemapArticlePath,
  buildXml,
} from '../../scripts/generate-sitemap.mjs'

const ORIGIN = 'https://techvisiondz.com'

describe('build-time article URL generation (trailing-slash)', () => {
  it('generate-og articlePath uses the trailing-slash form', () => {
    expect(ogArticlePath('arq', 'my-slug')).toBe('/article/my-slug/')
    expect(ogArticlePath('en', 'my-slug')).toBe('/en/article/my-slug/')
    expect(ogArticlePath('ar', 'my-slug')).toBe('/ar/article/my-slug/')
    expect(ogArticlePath('fr', 'my-slug')).toBe('/fr/article/my-slug/')
    expect(ogArticlePath('ru', 'my-slug')).toBe('/ru/article/my-slug/')
    expect(ogArticlePath('arq', 'my-slug')).not.toBe('/article/my-slug')
  })

  it('generate-sitemap articlePath uses the trailing-slash form', () => {
    expect(sitemapArticlePath('arq', 'my-slug')).toBe('/article/my-slug/')
    expect(sitemapArticlePath('en', 'my-slug')).toBe('/en/article/my-slug/')
    expect(sitemapArticlePath('ar', 'my-slug')).toBe('/ar/article/my-slug/')
    expect(sitemapArticlePath('ru', 'my-slug')).toBe('/ru/article/my-slug/')
    expect(sitemapArticlePath('arq', 'my-slug')).not.toBe('/article/my-slug')
  })

  it('buildSeoBlock emits trailing-slash canonical, og:url, hreflang and x-default', () => {
    const meta = {
      canonical: `${ORIGIN}/article/test-slug/`,
      alternates: [
        { hreflang: 'ar-DZ', href: `${ORIGIN}/article/test-slug/` },
        { hreflang: 'en', href: `${ORIGIN}/en/article/test-slug/` },
        { hreflang: 'ru', href: `${ORIGIN}/ru/article/test-slug/` },
      ],
      xDefault: `${ORIGIN}/article/test-slug/`,
      description: 'desc',
      ogType: 'article',
      ogLocale: 'ar_DZ',
      ogTitle: 'Title',
      ogDescription: 'desc',
      ogImage: `${ORIGIN}/favicon.png`,
    }
    const html = buildSeoBlock(meta)
    expect(html).toContain(
      `rel="canonical" data-seo="1" href="${ORIGIN}/article/test-slug/"`,
    )
    expect(html).toContain(
      `property="og:url" content="${ORIGIN}/article/test-slug/"`,
    )
    expect(html).toContain(
      `hreflang="en" href="${ORIGIN}/en/article/test-slug/"`,
    )
    expect(html).toContain(
      `hreflang="ru" href="${ORIGIN}/ru/article/test-slug/"`,
    )
    expect(html).toContain(
      `hreflang="x-default" href="${ORIGIN}/article/test-slug/"`,
    )
    expect(html).not.toContain(`${ORIGIN}/article/test-slug"`)
  })

  it('buildXml emits trailing-slash article loc and hreflang alternates', () => {
    const xml = buildXml(ORIGIN, [
      {
        path: '/article/slug/',
        changefreq: 'daily',
        priority: '0.9',
        alternates: [
          { hreflang: 'ar-DZ', path: '/article/slug/' },
          { hreflang: 'en', path: '/en/article/slug/' },
          { hreflang: 'ru', path: '/ru/article/slug/' },
        ],
      },
    ])
    expect(xml).toContain(`<loc>${ORIGIN}/article/slug/</loc>`)
    expect(xml).toContain(
      `hreflang="en" href="${ORIGIN}/en/article/slug/"`,
    )
    expect(xml).toContain(
      `hreflang="ru" href="${ORIGIN}/ru/article/slug/"`,
    )
    expect(xml).not.toContain(`${ORIGIN}/article/slug</loc>`)
  })
})