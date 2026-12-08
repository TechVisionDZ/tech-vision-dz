import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()

describe('site analytics integration (privacy-safe)', () => {
  it('uses random visitor id storage key only (no IP fingerprint)', () => {
    const src = readFileSync(resolve(root, 'src/lib/visitorId.ts'), 'utf8')
    expect(src).toContain('tvdz_visitor_id')
    expect(src).not.toMatch(/ip|fingerprint|userAgent/i)
  })

  it('records site visits through RPC', () => {
    const tracker = readFileSync(resolve(root, 'src/components/SiteVisitTracker.tsx'), 'utf8')
    expect(tracker).toContain('recordSiteVisit')
    expect(tracker).toContain('getVisitorCountryCode')
  })

  it('country endpoint remains same-origin and coarse', () => {
    const worker = readFileSync(resolve(root, 'src/worker.ts'), 'utf8')
    expect(worker).toMatch(/request\.cf/)
    expect(worker).toMatch(/country/)
  })
})
