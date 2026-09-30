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
  it('restricts script-src to self only, with no third-party or inline exceptions', () => {
    expect(parseDirective('script-src')).toEqual(["'self'"])
  })

  it('keeps the app origins and embed platforms out of script-src', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).not.toContain("'unsafe-inline'")
    expect(scriptSrc).not.toContain("'unsafe-eval'")
    expect(scriptSrc).not.toContain("'strict-dynamic'")
    for (const token of scriptSrc) {
      expect(token.startsWith("'") || token === "'self'").toBe(true)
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

  it('allows no advertising origin anywhere in the policy', () => {
    for (const origin of [
      'https://pagead2.googlesyndication.com',
      'https://nap5k.com',
      'https://al5sm.com',
      'https://jhnwr.com',
      'https://my.rtmark.net',
      'https://255md.com',
    ]) {
      expect(headersText).not.toContain(origin)
    }
  })

  it('allows no advertising script or publisher identifier in index.html', () => {
    for (const pattern of [
      /monetag/i,
      /tag\.min\.js/i,
      /dataset\.zone/,
      /adsbygoogle/i,
      /ca-pub-/i,
      /pub-\d+/i,
      /11865371/,
      /11874276/,
    ]) {
      expect(htmlText).not.toMatch(pattern)
    }
  })
})
