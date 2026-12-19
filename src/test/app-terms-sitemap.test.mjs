import { describe, expect, it } from 'vitest'
import { STATIC_ROUTES, buildXml } from '../../scripts/generate-sitemap.mjs'

const ORIGIN = 'https://techvisiondz.com'
const TERMS_PATHS = ['/app/terms', '/Noor/Terms', '/Notey/Terms', '/TechyPlayer/Terms']

describe('app Terms sitemap routes', () => {
  it('publishes the four Terms URLs with exact capitalisation', () => {
    const paths = STATIC_ROUTES.map((route) => route.path)
    for (const path of TERMS_PATHS) {
      expect(paths).toContain(path)
    }
    expect(paths).not.toContain('/noor/terms')
    expect(paths).not.toContain('/notey/terms')
  })

  it('does not duplicate any static sitemap route', () => {
    const paths = STATIC_ROUTES.map((route) => route.path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('renders all three Terms URLs into the sitemap XML', () => {
    const xml = buildXml(ORIGIN, STATIC_ROUTES)
    for (const path of TERMS_PATHS) {
      expect(xml).toContain(`<loc>${ORIGIN}${path}</loc>`)
    }
  })
})
