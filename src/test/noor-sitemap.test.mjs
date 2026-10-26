import { describe, expect, it } from 'vitest'
import {
  STATIC_ROUTES,
  buildXml,
} from '../../scripts/generate-sitemap.mjs'

const ORIGIN = 'https://techvisiondz.com'

describe('NOOR sitemap routes', () => {
  it('publishes both canonical NOOR routes with exact capitalisation', () => {
    const paths = STATIC_ROUTES.map((route) => route.path)
    expect(paths).toContain('/Noor')
    expect(paths).toContain('/Noor/Privacy')
    expect(paths).not.toContain('/noor')
    expect(paths).not.toContain('/noor/privacy')
  })

  it('does not duplicate any static sitemap route', () => {
    const paths = STATIC_ROUTES.map((route) => route.path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('renders both NOOR URLs into the sitemap XML', () => {
    const xml = buildXml(ORIGIN, STATIC_ROUTES)
    expect(xml).toContain(`<loc>${ORIGIN}/Noor</loc>`)
    expect(xml).toContain(`<loc>${ORIGIN}/Noor/Privacy</loc>`)
    expect(xml).not.toContain(`<loc>${ORIGIN}/noor</loc>`)
  })

  it('deduplicates duplicate URLs while preserving first occurrence and exact capitalization', () => {
    const routesWithDuplicates = [
      ...STATIC_ROUTES,
      { path: '/Noor', changefreq: 'monthly', priority: '0.6' },
      { path: '/about', changefreq: 'monthly', priority: '0.5' },
      { path: '/Noor/Privacy', changefreq: 'yearly', priority: '0.3' },
    ]
    const xml = buildXml(ORIGIN, routesWithDuplicates)
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])

    expect(locs.filter((loc) => loc === `${ORIGIN}/Noor`)).toHaveLength(1)
    expect(locs.filter((loc) => loc === `${ORIGIN}/Noor/Privacy`)).toHaveLength(
      1,
    )
    expect(locs.filter((loc) => loc === `${ORIGIN}/about`)).toHaveLength(1)
    expect(locs).toContain(`${ORIGIN}/Noor`)
    expect(locs).toContain(`${ORIGIN}/Noor/Privacy`)
    expect(locs.some((loc) => loc.includes('/noor'))).toBe(false)
  })
})
