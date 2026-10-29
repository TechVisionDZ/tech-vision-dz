import { describe, expect, it } from 'vitest'
import { STATIC_ROUTES, buildXml } from '../../scripts/generate-sitemap.mjs'

const ORIGIN = 'https://techvisiondz.com'

describe('legal sitemap routes', () => {
  it('publishes the Terms and Copyright Policy URLs', () => {
    const paths = STATIC_ROUTES.map((route) => route.path)
    expect(paths).toContain('/terms')
    expect(paths).toContain('/copyright-policy')
  })

  it('renders both legal URLs into the sitemap XML', () => {
    const xml = buildXml(ORIGIN, STATIC_ROUTES)
    expect(xml).toContain(`<loc>${ORIGIN}/terms</loc>`)
    expect(xml).toContain(`<loc>${ORIGIN}/copyright-policy</loc>`)
  })
})
