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

function monetagBootstrapScript(): string {
  const match = htmlText.match(/<script data-cfasync="false">([\s\S]*?)<\/script>/)
  expect(
    match,
    'index.html must contain the Monetag bootstrap with data-cfasync="false"',
  ).toBeDefined()
  return match![1]
}

function onclickBootstrapScript(): string {
  const match = htmlText.match(/<script>([\s\S]*?)<\/script>/)
  expect(
    match,
    'index.html must contain the Monetag Onclick bootstrap (zone 11874276)',
  ).toBeDefined()
  const body = match![1]
  expect(body).toContain("s.dataset.zone='11874276'")
  expect(body).toContain("s.src='https://al5sm.com/tag.min.js'")
  return body
}

function sha256Base64(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('base64')
}

describe('production CSP (public/_headers)', () => {
  it('allows the existing AdSense loader origin in script-src', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).toContain("'self'")
    expect(scriptSrc).toContain('https://pagead2.googlesyndication.com')
  })

  it('keeps the AdSense origin scoped to script-src without broadening other directives', () => {
    const occurrences =
      cspValue().match(/https:\/\/pagead2\.googlesyndication\.com/g) ?? []
    expect(occurrences).toHaveLength(1)
    const unrelated = [
      parseDirective('connect-src'),
      parseDirective('img-src'),
      parseDirective('media-src'),
      parseDirective('frame-src'),
    ]
    for (const directive of unrelated) {
      expect(directive).not.toContain('https://pagead2.googlesyndication.com')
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

  it('allows the Monetag In-Page Push loader origin in script-src', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).toContain('https://nap5k.com')
  })

  it('allows only the exact Monetag bootstrap via hash, never unsafe-inline', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).toContain(
      "'sha256-JBq/F2kgvbUjlKiNz6ZUbKVPyc3SX1OJAYMI73xJ7fo='",
    )
    expect(scriptSrc).not.toContain("'unsafe-inline'")
  })

  it('does not use strict-dynamic in script-src', () => {
    expect(parseDirective('script-src')).not.toContain("'strict-dynamic'")
  })

  it('keeps the Monetag origin scoped to script-src without broadening other directives', () => {
    const occurrences = cspValue().match(/https:\/\/nap5k\.com/g) ?? []
    expect(occurrences).toHaveLength(1)
    const unrelated = [
      parseDirective('connect-src'),
      parseDirective('img-src'),
      parseDirective('media-src'),
      parseDirective('frame-src'),
    ]
    for (const directive of unrelated) {
      expect(directive).not.toContain('https://nap5k.com')
    }
  })

  it('allows the Monetag runtime endpoint only in connect-src', () => {
    expect(parseDirective('connect-src')).toContain('https://jhnwr.com')
    const excluded = [
      parseDirective('script-src'),
      parseDirective('img-src'),
      parseDirective('media-src'),
      parseDirective('frame-src'),
    ]
    for (const directive of excluded) {
      expect(directive).not.toContain('https://jhnwr.com')
    }
  })

  it('allows the Monetag tracking endpoint only in connect-src', () => {
    expect(parseDirective('connect-src')).toContain('https://my.rtmark.net')
    const excluded = [
      parseDirective('script-src'),
      parseDirective('img-src'),
      parseDirective('media-src'),
      parseDirective('frame-src'),
    ]
    for (const directive of excluded) {
      expect(directive).not.toContain('https://my.rtmark.net')
    }
  })

  it('marks the Monetag bootstrap with data-cfasync="false"', () => {
    expect(htmlText).toMatch(/<script data-cfasync="false">/)
  })

  it('keeps CSP delivery header-only with no http-equiv CSP meta', () => {
    expect(htmlText).not.toMatch(/http-equiv\s*=\s*"Content-Security-Policy"/)
  })

  it('keeps the script-src hash in sync with the exact Monetag bootstrap in index.html', () => {
    const expected = `'sha256-${sha256Base64(monetagBootstrapScript())}'`
    expect(parseDirective('script-src')).toContain(expected)
  })

  it('allows the Monetag Onclick (popunder) loader origin in script-src', () => {
    const scriptSrc = parseDirective('script-src')
    expect(scriptSrc).toContain('https://al5sm.com')
  })

  it('keeps the Onclick origin scoped to script-src without broadening other directives', () => {
    const occurrences = cspValue().match(/https:\/\/al5sm\.com/g) ?? []
    expect(occurrences).toHaveLength(1)
    const unrelated = [
      parseDirective('connect-src'),
      parseDirective('img-src'),
      parseDirective('media-src'),
      parseDirective('frame-src'),
    ]
    for (const directive of unrelated) {
      expect(directive).not.toContain('https://al5sm.com')
    }
  })

  it('allows the Monetag Onclick SSP endpoint only in connect-src', () => {
    expect(parseDirective('connect-src')).toContain('https://255md.com')
    const excluded = [
      parseDirective('script-src'),
      parseDirective('img-src'),
      parseDirective('media-src'),
      parseDirective('frame-src'),
    ]
    for (const directive of excluded) {
      expect(directive).not.toContain('https://255md.com')
    }
  })

  it('keeps the script-src hash in sync with the exact Onclick bootstrap in index.html', () => {
    const expected = `'sha256-${sha256Base64(onclickBootstrapScript())}'`
    expect(parseDirective('script-src')).toContain(expected)
  })

  it('keeps both Monetag zones intact in index.html', () => {
    expect(htmlText).toContain("s.dataset.zone='11865371'")
    expect(htmlText).toContain("s.src='https://nap5k.com/tag.min.js'")
    expect(htmlText).toContain("s.dataset.zone='11874276'")
    expect(htmlText).toContain("s.src='https://al5sm.com/tag.min.js'")
  })
})