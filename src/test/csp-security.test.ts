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
  it('restricts script-src to self plus the two Microsoft Clarity hosts', () => {
    expect(parseDirective('script-src')).toEqual([
      "'self'",
      // Clarity tag loader (www.clarity.ms/tag/<id>) and the clarity.js bundle
      // it injects. Both are exact hosts: no wildcard, no unsafe-inline.
      'https://www.clarity.ms',
      'https://scripts.clarity.ms',
    ])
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

  it('keeps the Supabase, prayer-times and font origins in connect-src', () => {
    const connectSrc = parseDirective('connect-src')
    expect(connectSrc).toContain("'self'")
    expect(connectSrc).toContain('https://cjkfpnblatwnuqfwabwm.supabase.co')
    expect(connectSrc).toContain('https://api.aladhan.com')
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
    // No advertising tag may live in the HTML shell: not an inline loader, not a
    // third-party <script src>, and not a vendor verification <meta>.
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
      expect(htmlText).not.toMatch(pattern)
    }
  })
})
