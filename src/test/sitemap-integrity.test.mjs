import { describe, expect, it } from 'vitest'
import {
  isUsableSitemap,
  decideSitemapWrite,
  STATIC_ROUTES,
} from '../../scripts/generate-sitemap.mjs'

const ORIGIN = 'https://techvisiondz.com'

function makeXmlWithUrls(count, includeArticles = true) {
  const urls = []
  for (let i = 0; i < count; i++) {
    const path = includeArticles && i % 2 === 0 ? `/article/slug-${i}/` : `/page-${i}`
    urls.push(`  <url>
    <loc>${ORIGIN}${path}</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`)
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`
}

describe('sitemap integrity and last-known-good protection', () => {
  it('rejects tiny sitemaps (static routes only or very few URLs) as incomplete', () => {
    const tinyStatic = makeXmlWithUrls(11, false)
    expect(isUsableSitemap(tinyStatic)).toBe(false)
  })

  it('rejects partial sitemaps with few article URLs (< 500 total URLs)', () => {
    const partial = makeXmlWithUrls(120, true)
    expect(isUsableSitemap(partial)).toBe(false)
  })

  it('qualifies large sitemaps (>= 500 URLs with article paths) as complete last-known-good', () => {
    const complete = makeXmlWithUrls(500, true)
    expect(isUsableSitemap(complete)).toBe(true)
  })

  it('preserves an existing large sitemap when Supabase is unavailable (dynamicAvailable = false)', () => {
    const existing = makeXmlWithUrls(1000, true)
    const decision = decideSitemapWrite({
      dynamicAvailable: false,
      generatedCount: 11,
      existingContent: existing,
    })
    expect(decision).toEqual({
      write: false,
      bootstrap: false,
      preserve: true,
    })
  })

  it('preserves an existing large sitemap when a successful Supabase response returns incomplete data (e.g. 200 URLs instead of 1000)', () => {
    const existing = makeXmlWithUrls(1000, true)
    const decision = decideSitemapWrite({
      dynamicAvailable: true,
      generatedCount: 200,
      existingContent: existing,
    })
    expect(decision).toEqual({
      write: false,
      bootstrap: false,
      preserve: true,
    })
  })

  it('allows writing when existing is 1000 and generated is 900 (minor delta within 20% tolerance)', () => {
    const existing = makeXmlWithUrls(1000, true)
    const decision = decideSitemapWrite({
      dynamicAvailable: true,
      generatedCount: 900,
      existingContent: existing,
    })
    expect(decision.write).toBe(true)
  })

  it('preserves existing sitemap when existing is 1000 and generated is 700 (drop exceeds 20% tolerance)', () => {
    const existing = makeXmlWithUrls(1000, true)
    const decision = decideSitemapWrite({
      dynamicAvailable: true,
      generatedCount: 700,
      existingContent: existing,
    })
    expect(decision).toEqual({
      write: false,
      bootstrap: false,
      preserve: true,
    })
  })

  it('preserves existing sitemap when existing is 1000 and generated is 400 (falls below 500 absolute threshold)', () => {
    const existing = makeXmlWithUrls(1000, true)
    const decision = decideSitemapWrite({
      dynamicAvailable: true,
      generatedCount: 400,
      existingContent: existing,
    })
    expect(decision).toEqual({
      write: false,
      bootstrap: false,
      preserve: true,
    })
  })

  it('writes new sitemap when no existing sitemap is present and Supabase is available', () => {
    const decision = decideSitemapWrite({
      dynamicAvailable: true,
      generatedCount: 800,
      existingContent: null,
    })
    expect(decision).toEqual({
      write: true,
      bootstrap: false,
      preserve: false,
    })
  })

  it('writes bootstrap sitemap when no existing sitemap is present and Supabase is unavailable', () => {
    const decision = decideSitemapWrite({
      dynamicAvailable: false,
      generatedCount: 0,
      existingContent: null,
    })
    expect(decision).toEqual({
      write: true,
      bootstrap: true,
      preserve: false,
    })
  })

  it('preserves legitimate static routes in generated output', () => {
    const staticPaths = STATIC_ROUTES.map((r) => r.path)
    expect(staticPaths).toContain('/')
    expect(staticPaths).toContain('/news')
    expect(staticPaths).toContain('/about')
    expect(staticPaths).toContain('/contact')
    expect(staticPaths).toContain('/privacy-policy')
    expect(staticPaths).toContain('/terms')
  })
})
