/// <reference types="node" />
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const headersPath = resolve(process.cwd(), 'public/_headers')
const headersText = readFileSync(headersPath, 'utf8')
const indexPath = resolve(process.cwd(), 'index.html')
const htmlText = readFileSync(indexPath, 'utf8')

function cspValue(): string {
  const line = headersText
    .split('\n')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith('Content-Security-Policy:'))
  expect(line, 'public/_headers must contain a Content-Security-Policy line').toBeDefined()
  return line!.slice('Content-Security-Policy:'.length).trim()
}

function parseDirective(name: string): string[] {
  const value = cspValue()
  const directive = value
    .split(';')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(`${name} `))
  expect(directive, `CSP must contain the ${name} directive`).toBeDefined()
  return directive!.slice(name.length).trim().split(/\s+/)
}

// Origins of every advertising, analytics and push integration this project has
// removed. They must never come back into the header: script-src with no
// third-party origin is what turns a compromised vendor into a CSP violation
// instead of running code.
const REMOVED_VENDOR_ORIGINS = [
  'https://www.clarity.ms',
  'https://scripts.clarity.ms',
  'https://i.clarity.ms',
  'https://c.clarity.ms',
  'https://5gvci.com',
  'https://3nbf4.com',
  'https://bauval.org',
  'https://static.nresystems.com',
  'https://cdn.storageimagedisplay.com',
  'https://landings-cdn.adsterratech.com',
]

describe('production CSP (public/_headers)', () => {
  it('anchors script-src to self plus the theme-bootstrap hash only', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).toContain("'self'")
    for (const token of scriptSrc) {
      const isKeyword = token.startsWith("'") && token.endsWith("'")
      expect(
        isKeyword,
        `script-src must not allow a remote origin (found ${token})`,
      ).toBe(true)
    }
    // Every keyword is either 'self' or the exact sha256 of the bootstrap.
    expect(
      scriptSrc.filter((token) => !token.startsWith("'sha256-")),
    ).toEqual(["'self'"])
  })

  it('allows no advertising, analytics or push origin anywhere in the header', () => {
    for (const origin of REMOVED_VENDOR_ORIGINS) {
      expect(headersText).not.toContain(origin)
    }
  })

  it('does not weaken script-src with inline or eval keywords', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).not.toContain("'unsafe-inline'")
    expect(scriptSrc).not.toContain("'unsafe-eval'")
    expect(scriptSrc).not.toContain("'strict-dynamic'")
  })

  it('pins default-src to self so an unknown directive cannot fall open', () => {
    expect(parseDirective('default-src')).toEqual(["'self'"])
  })

  it('keeps all existing embed frame-src hosts', () => {
    const frameSrc = parseDirective('frame-src')
    for (const host of [
      'https://www.youtube.com',
      'https://www.facebook.com',
      'https://platform.twitter.com',
      'https://www.instagram.com',
      'https://www.tiktok.com',
    ]) {
      expect(frameSrc).toContain(host)
    }
  })

  it('keeps only first-party, Supabase and YouTube thumbnail image origins', () => {
    const imgSrc = parseDirective('img-src')
    expect(imgSrc).toEqual([
      "'self'",
      'data:',
      'https://cjkfpnblatwnuqfwabwm.supabase.co',
      'https://img.youtube.com',
    ])
  })

  it('keeps the hardened security directives intact', () => {
    expect(parseDirective('object-src')).toEqual(["'none'"])
    expect(parseDirective('base-uri')).toEqual(["'self'"])
    expect(parseDirective('frame-ancestors')).toEqual(["'self'"])
    expect(parseDirective('form-action')).toEqual(["'self'"])
    expect(parseDirective('worker-src')).toEqual(["'self'", 'blob:'])
  })

  it('does not introduce broad Google or wildcard origins', () => {
    const csp = cspValue()
    expect(csp).not.toMatch(/\*\.google\.com/)
    expect(csp).not.toMatch(/\*\.googlesyndication\.com/)
    expect(csp).not.toMatch(/\*\.doubleclick\.net/)
    // No scheme-wildcard or subdomain-wildcard origin may appear in the policy.
    expect(csp).not.toMatch(/\*\./)
    expect(csp).not.toMatch(/https:\*/)
  })

  it('serves fonts and styles from this origin only', () => {
    // Typography is self-hosted (src/fonts.css + public/fonts), so no external
    // font or stylesheet origin may remain in the policy.
    expect(parseDirective('font-src')).toEqual(["'self'"])
    expect(parseDirective('style-src')).not.toContain('https://fonts.googleapis.com')
    expect(cspValue()).not.toMatch(/fonts\.(googleapis|gstatic)\.com/)
    expect(parseDirective('media-src')).toContain('https://www.youtube.com')
  })

  it('keeps style-src unsafe-inline, which React still requires', () => {
    expect(parseDirective('style-src')).toContain("'unsafe-inline'")
  })

  it('keeps connect-src limited to first-party, Supabase and the prayer-times API', () => {
    expect(parseDirective('connect-src')).toEqual([
      "'self'",
      'https://cjkfpnblatwnuqfwabwm.supabase.co',
      'https://api.aladhan.com',
    ])
  })

  it('authorizes the inline pre-paint theme bootstrap by exact hash', () => {
    // index.html ships one inline classic script (the theme bootstrap) so the
    // correct theme is applied before first paint. script-src has no
    // 'unsafe-inline', so that script only runs if this hash matches its exact
    // text content. Recomputing it here means editing the bootstrap without
    // rotating the CSP hash fails CI instead of silently reintroducing the
    // dark-to-light flash in production.
    //
    // Normalize CRLF to LF so the hash is stable across Windows/ Linux
    // checkouts (core.autocrlf). The CSP header carries both forms.
    const inline = htmlText.match(/<script>([\s\S]*?)<\/script>/)
    expect(inline, 'index.html must contain the inline theme bootstrap').not.toBeNull()
    const script = inline![1].replace(/\r\n/g, '\n')
    const hash = createHash('sha256').update(script, 'utf8').digest('base64')
    expect(parseDirective('script-src')).toContain(`'sha256-${hash}'`)
  })

  it('keeps CSP delivery header-only with no http-equiv CSP meta', () => {
    expect(htmlText).not.toMatch(/http-equiv\s*=\s*"Content-Security-Policy"/)
  })

  it('ships no external script tag in the HTML shell', () => {
    // The shell may load exactly two scripts: the inline theme bootstrap (by
    // hash) and the module entry point. Any third-party <script src="https://…">
    // would need a script-src origin, and there is none.
    const scriptTags = htmlText.match(/<script\b[^>]*>/g) ?? []
    expect(scriptTags).toHaveLength(2)
    const externalSources = Array.from(
      htmlText.matchAll(/<script[^>]*\bsrc="([^"]+)"/g),
      (match) => match[1],
    )
    expect(externalSources).toEqual(['/src/main.tsx'])
  })

  it('keeps previously rejected advertising and tracking origins blocked everywhere', () => {
    for (const origin of [
      'https://pagead2.googlesyndication.com',
      'https://nap5k.com',
      'https://al5sm.com',
      'https://jhnwr.com',
      'https://my.rtmark.net',
      'https://255md.com',
    ]) {
      expect(headersText).not.toContain(origin)
      for (const directive of cspValue().split(';').map((entry) => entry.trim())) {
        expect(directive).not.toContain(origin)
      }
    }
  })
})

describe('hardened response headers (public/_headers)', () => {
  it('denies plugin content, cross-domain policy files and notification prompts', () => {
    expect(headersText).toContain('X-Permitted-Cross-Domain-Policies: none')
    expect(headersText).toContain('X-Content-Type-Options: nosniff')
    expect(headersText).toContain('X-Frame-Options: SAMEORIGIN')
    expect(headersText).toMatch(/Permissions-Policy:.*notifications=\(\)/)
    // Geolocation is allowed for this origin only, so the optional "use my
    // location" button on /prayer-times can prompt; every other policy stays
    // denied and no wildcard is permitted.
    expect(headersText).toMatch(/Permissions-Policy:.*geolocation=\(self\)/)
    expect(headersText).not.toMatch(/geolocation=\(\)/)
    expect(headersText).not.toMatch(/geolocation=\*/)
    expect(headersText).toContain('Cross-Origin-Opener-Policy: same-origin')
    expect(headersText).toContain('Cross-Origin-Resource-Policy: same-origin')
    expect(headersText).toContain(
      'Strict-Transport-Security: max-age=31536000; includeSubDomains',
    )
    expect(headersText).toContain(
      'Referrer-Policy: strict-origin-when-cross-origin',
    )
  })

  it('keeps hashed assets immutable and the HTML shell revalidated', () => {
    expect(headersText).toMatch(
      /\/assets\/\*[\s\S]*?Cache-Control: public, max-age=31536000, immutable/,
    )
    // The shell keeps a stable filename, so a cached copy would pin visitors to
    // a stale bundle hash. Both the root and every .html path must revalidate.
    expect(headersText).toMatch(
      /\n\/\n\s+Cache-Control: public, max-age=0, must-revalidate/,
    )
    expect(headersText).toMatch(
      /\n\/\*\.html\n\s+Cache-Control: public, max-age=0, must-revalidate/,
    )
  })

  it('never lets an authenticated route be cached', () => {
    // These client routes are served the SPA shell. A stored copy would pin a
    // visitor to a stale bundle hash and survive sign-out on a shared device.
    for (const route of ['/auth/*', '/account', '/account/*', '/admin', '/admin/*']) {
      const escaped = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      expect(headersText, `${route} must be no-store`).toMatch(
        new RegExp(`\\n${escaped}\\n\\s+Cache-Control: no-store`),
      )
    }
  })
})
