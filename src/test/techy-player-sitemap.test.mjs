import { describe, expect, it } from 'vitest'
import { STATIC_ROUTES, buildXml } from '../../scripts/generate-sitemap.mjs'

const ORIGIN = 'https://techvisiondz.com'

describe('Techy Player sitemap routes', () => {
  it('publishes all three Techy Player URLs with exact capitalization', () => {
    const paths = STATIC_ROUTES.map((route) => route.path)
    expect(paths).toContain('/TechyPlayer')
    expect(paths).toContain('/TechyPlayer/Privacy')
    expect(paths).toContain('/TechyPlayer/Terms')
    expect(paths).not.toContain('/techyplayer')
    expect(paths).not.toContain('/techyplayer/privacy')
    expect(paths).not.toContain('/techyplayer/terms')
  })

  it('renders all three Techy Player URLs into the sitemap XML', () => {
    const xml = buildXml(ORIGIN, STATIC_ROUTES)
    expect(xml).toContain(`<loc>${ORIGIN}/TechyPlayer</loc>`)
    expect(xml).toContain(`<loc>${ORIGIN}/TechyPlayer/Privacy</loc>`)
    expect(xml).toContain(`<loc>${ORIGIN}/TechyPlayer/Terms</loc>`)
  })
})
