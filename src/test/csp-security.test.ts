/// <reference types="node" />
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

describe('production CSP (public/_headers)', () => {
  // Every third-party script origin the app actually loads, with the source
  // file that loads it. Adding a new integration means adding it here too, so
  // the origin is a reviewed decision rather than an unreviewed header edit.
  // Asserted with `arrayContaining` on purpose: a positional `toEqual` on the
  // whole array made this test fail whenever a legitimate integration was
  // added without touching the test (which is how `https://bauval.org`
  // shipped and left this suite red). Ordering is not a security property;
  // presence, shape and the deny-lists below are.
  const REQUIRED_SCRIPT_ORIGINS = [
    // Microsoft Clarity tag loader (index.html) and the clarity.js bundle it
    // injects.
    'https://www.clarity.ms',
    'https://scripts.clarity.ms',
    // Adsterra native banner loader (src/components/AdsterraNativeBanner.tsx).
    'https://bauval.org',
    // Monetag Push Notifications tag (static in index.html, zone 12063398).
    'https://5gvci.com',
    // Monetag service-worker import target (public/sw.js -> importScripts).
    'https://3nbf4.com',
  ]

  it('keeps script-src anchored to self and allows the known script origins', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).toContain("'self'")
    for (const origin of REQUIRED_SCRIPT_ORIGINS) {
      expect(scriptSrc, `script-src must allow ${origin}`).toContain(origin)
    }
  })

  it('keeps the app origins and embed platforms out of script-src', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).not.toContain("'unsafe-inline'")
    expect(scriptSrc).not.toContain("'unsafe-eval'")
    expect(scriptSrc).not.toContain("'strict-dynamic'")
    for (const token of scriptSrc) {
      // Either a CSP keyword ('self', 'nonce-...') or a single explicit https
      // host. The anchor rejects wildcards and scheme-only sources such as
      // `https:` or `https://*.clarity.ms`.
      expect(token.startsWith("'") || /^https:\/\/[a-z0-9.-]+$/.test(token)).toBe(true)
    }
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

  it('keeps the YouTube thumbnail origin in img-src', () => {
    expect(parseDirective('img-src')).toContain('https://img.youtube.com')
  })

  it('keeps the Adsterra referral banner image origin in img-src', () => {
    // Static 300x250 referral banner (src/components/AdsterraReferralBanner.tsx).
    expect(parseDirective('img-src')).toContain(
      'https://landings-cdn.adsterratech.com',
    )
  })

  it('keeps the hardened security directives intact', () => {
    expect(parseDirective('object-src')).toEqual(["'none'"])
    expect(parseDirective('base-uri')).toEqual(["'self'"])
    expect(parseDirective('frame-ancestors')).toEqual(["'self'"])
    expect(parseDirective('form-action')).toEqual(["'self'"])
    expect(parseDirective('worker-src')).toEqual(["'self'", 'blob:'])
  })

  it('does not introduce broad Google or wildcard origins', () => {
    expect(headersText).not.toMatch(/\*\.google\.com/)
    expect(headersText).not.toMatch(/\*\.googlesyndication\.com/)
    expect(headersText).not.toMatch(/\*\.doubleclick\.net/)
    expect(headersText).not.toMatch(/\*\./)
  })

  it('keeps the existing font and media origins required by the app', () => {
    expect(parseDirective('style-src')).toContain('https://fonts.googleapis.com')
    expect(parseDirective('font-src')).toContain('https://fonts.gstatic.com')
    expect(parseDirective('media-src')).toContain('https://www.youtube.com')
  })

  it('keeps style-src unsafe-inline, which React still requires', () => {
    expect(parseDirective('style-src')).toContain("'unsafe-inline'")
  })

  it('keeps the Supabase, prayer-times and Monetag origins in connect-src', () => {
    const connectSrc = parseDirective('connect-src')
    expect(connectSrc).toContain("'self'")
    expect(connectSrc).toContain('https://cjkfpnblatwnuqfwabwm.supabase.co')
    expect(connectSrc).toContain('https://api.aladhan.com')
    // Monetag Push Notifications: the tag's own fetch() calls and the
    // service-worker script's requests (public/sw.js).
    expect(connectSrc).toContain('https://5gvci.com')
    expect(connectSrc).toContain('https://3nbf4.com')
  })

  it('keeps CSP delivery header-only with no http-equiv CSP meta', () => {
    expect(htmlText).not.toMatch(/http-equiv\s*=\s*"Content-Security-Policy"/)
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

  it('keeps third-party ad scripts and publisher identifiers out of index.html', () => {
    // Exactly ONE approved push-notification tag may live in the HTML shell:
    // Monetag's documented integration requires it directly below <head>
    // (zone 12063398). Everything else stays banned: every other ad script,
    // inline loader, legacy zone id, and vendor verification <meta>.
    const approvedPushTag =
      /<script[^>]*src="https:\/\/5gvci\.com\/act\/files\/tag\.min\.js\?z=12063398"[^>]*><\/script>/
    expect(htmlText.match(new RegExp(approvedPushTag, 'g')) ?? []).toHaveLength(1)
    const shellWithoutApprovedTag = htmlText.replace(approvedPushTag, '')
    for (const pattern of [
      /monetag/i,
      /hilltop/i,
      /shameful-farm/i,
      /tag\.min\.js/i,
      /dataset\.zone/,
      /adsbygoogle/i,
      /adsense/i,
      /ca-pub-/i,
      /pub-\d+/i,
      /11865371/,
      /11874276/,
      /11928500/,
      // Any 40-hex self-referential <meta> is a vendor site-verification tag
      // (HilltopAds, Monetag, AdSense and others all use this shape).
      /<meta\s+name="[a-f0-9]{40}"\s+content="[a-f0-9]{40}"/,
    ]) {
      expect(shellWithoutApprovedTag).not.toMatch(pattern)
    }
  })
})
