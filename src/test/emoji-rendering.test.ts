/// <reference types="node" />
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const fontsCss = readFileSync(resolve(root, 'src/fonts.css'), 'utf8')
const indexCss = readFileSync(resolve(root, 'src/index.css'), 'utf8')

describe('Unicode emoji rendering', () => {
  it('self-hosts a flag font scoped to regional-indicator pairs', () => {
    const face = fontsCss.match(
      /@font-face\s*\{[^}]*font-family:\s*'Twemoji Country Flags'[^}]*\}/,
    )
    expect(face, 'fonts.css must declare the Twemoji Country Flags face').not.toBeNull()
    expect(face![0]).toContain("url('/fonts/twemoji-country-flags.woff2')")
    // U+1F1E6-1F1FF are the regional indicator letters a flag emoji is built
    // from. Without this range the browser would use the font for ordinary
    // text, so the face must stay scoped to the flag block only.
    expect(face![0]).toContain('unicode-range: U+1F1E6-1F1FF;')
  })

  it('ships the flag font locally instead of loading it from a CDN', () => {
    const file = resolve(root, 'public/fonts/twemoji-country-flags.woff2')
    expect(statSync(file).size).toBeGreaterThan(10_000)
    expect(fontsCss).not.toMatch(/https:\/\/[^'"]*\.woff2/i)
  })

  it('puts the emoji fonts ahead of the text fallbacks in both stacks', () => {
    const emojiToken = indexCss.match(/--font-emoji:\s*([^;]+);/)
    expect(emojiToken).not.toBeNull()
    const emoji = emojiToken![1]
    expect(emoji).toContain("'Twemoji Country Flags'")
    expect(emoji).toContain("'Apple Color Emoji'")
    expect(emoji).toContain("'Segoe UI Emoji'")
    expect(emoji).toContain("'Noto Color Emoji'")
    // The flag/emoji faces must resolve before the Latin fallback, otherwise
    // Windows renders 🇩🇿 as the letters "DZ".
    expect(emoji.indexOf("'Twemoji Country Flags'")).toBeLessThan(
      emoji.indexOf("'Noto Color Emoji'"),
    )

    for (const token of ['--font-sans', '--font-arabic']) {
      const value = indexCss.match(new RegExp(`${token}:\\s*([^;]+);`))
      expect(value, `${token} must exist`).not.toBeNull()
      expect(value![1]).toContain('var(--font-emoji)')
    }
  })

  it('keeps the emoji font same-origin for the CSP', () => {
    // font-src 'self' is asserted by csp-security.test.ts; this guards the
    // asset path so the emoji font can never be served cross-origin.
    const headers = readFileSync(resolve(root, 'public/_headers'), 'utf8')
    expect(headers).toMatch(/font-src 'self'/)
  })
})
