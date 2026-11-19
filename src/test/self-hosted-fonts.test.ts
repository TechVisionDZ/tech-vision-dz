/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Phase 10: typography is self-hosted, so the page must never contact Google
// Fonts. These checks read the shipped files as text (the same convention the
// CSP and migration-contract tests use) and verify the font binaries are real
// WOFF2 files rather than a placeholder.

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

const fontsCss = read('src/fonts.css')
const headers = read('public/_headers')
const shell = read('index.html')

function faceBlocks(): string[] {
  return fontsCss.split('@font-face {').slice(1)
}

// fonts.css also declares the self-hosted flag emoji face (Twemoji Country
// Flags); the typography checks below are about the text family only.
function plexFaceBlocks(): string[] {
  return faceBlocks().filter((block) =>
    block.includes("font-family: 'IBM Plex Sans Arabic'"),
  )
}

describe('self-hosted fonts', () => {
  it('ships no Google Fonts request in the HTML shell', () => {
    expect(shell).not.toMatch(/fonts\.googleapis\.com/)
    expect(shell).not.toMatch(/fonts\.gstatic\.com/)
    expect(shell).not.toMatch(/<link[^>]+href="https:\/\/[^"]*fonts[^"]*"/)
  })

  it('preloads the two text faces from this origin', () => {
    const preloads = Array.from(
      shell.matchAll(/<link[^>]*\brel="preload"[^>]*\bhref="([^"]+)"/g),
      (match) => match[1],
    )
    expect(preloads).toContain('/fonts/plex-arabic-400-arabic.woff2')
    expect(preloads).toContain('/fonts/plex-arabic-400-latin.woff2')
    for (const href of preloads) {
      expect(href.startsWith('/fonts/')).toBe(true)
    }
  })

  it('is imported by the application entry point', () => {
    expect(read('src/main.tsx')).toContain("import './fonts.css'")
  })

  it('declares every weight the site uses, for all four subsets', () => {
    const blocks = plexFaceBlocks()
    expect(blocks).toHaveLength(20)

    const weights = new Set<number>()
    const subsets = new Set<string>()
    for (const block of blocks) {
      expect(block).toContain("font-family: 'IBM Plex Sans Arabic'")
      expect(block).toContain('font-display: swap')
      expect(block).toContain('font-style: normal')
      const weight = /font-weight: (\d+)/.exec(block)?.[1]
      if (weight) {
        weights.add(Number(weight))
      }
      const src = /src: url\('\/fonts\/plex-arabic-(\d+)-([a-z-]+)\.woff2'\)/.exec(
        block,
      )
      expect(src, 'every face points at a local /fonts file').not.toBeNull()
      subsets.add(src![2])
    }

    expect(Array.from(weights).sort((a, b) => a - b)).toEqual([
      300, 400, 500, 600, 700,
    ])
    expect(Array.from(subsets).sort()).toEqual([
      'arabic',
      'cyrillic-ext',
      'latin',
      'latin-ext',
    ])
  })

  it('points every declared file at a real WOFF2 binary', () => {
    const files = new Set(
      Array.from(
        fontsCss.matchAll(/url\('\/fonts\/([^']+)'\)/g),
        (match) => match[1],
      ),
    )
    const plexFiles = new Set(
      plexFaceBlocks().map(
        (block) => /url\('\/fonts\/([^']+)'\)/.exec(block)![1],
      ),
    )
    expect(plexFiles.size).toBe(20)
    // Twenty text subsets plus the self-hosted flag emoji font.
    expect(files.size).toBe(21)
    for (const file of files) {
      const path = resolve(root, 'public/fonts', file)
      expect(existsSync(path), `${file} must exist`).toBe(true)
      const magic = readFileSync(path).subarray(0, 4).toString('latin1')
      expect(magic, `${file} must be WOFF2`).toBe('wOF2')
    }
  })

  it('keeps glyph coverage for Arabic, Latin and Russian', () => {
    const arabic = plexFaceBlocks().filter((block) => block.includes('arabic.woff2'))
    const latin = plexFaceBlocks().filter((block) => /latin\.woff2/.test(block))
    const cyrillic = plexFaceBlocks().filter((block) =>
      block.includes('cyrillic-ext.woff2'),
    )

    expect(arabic.length).toBe(5)
    expect(latin.length).toBe(5)
    expect(cyrillic.length).toBe(5)

    for (const block of arabic) {
      expect(block).toContain('U+0600-06FF')
      expect(block).toContain('U+0750-077F')
    }
    for (const block of latin) {
      // U+0000-00FF carries basic Latin plus the letters French needs.
      expect(block).toMatch(/U\+0000-00FF/)
    }
    for (const block of cyrillic) {
      // The family ships a Cyrillic-Extended subset only; basic Cyrillic
      // (U+0400-045F) was never part of this webfont, so Russian already fell
      // back to the system font before this change. Keeping the same subset
      // preserves that behaviour exactly instead of silently dropping glyphs.
      expect(block).toMatch(/U\+0460-052F/)
    }
  })

  it('allows fonts from this origin only', () => {
    expect(headers).toMatch(/font-src 'self';/)
    expect(headers).not.toMatch(/fonts\.gstatic\.com/)
    expect(headers).not.toMatch(/fonts\.googleapis\.com/)
  })

  it('keeps the license notice next to the font files', () => {
    const license = read('public/fonts/OFL.txt')
    expect(license).toContain('SIL Open Font License')
    expect(license).toContain('IBM')
    expect(fontsCss).toContain('public/fonts/OFL.txt')
  })
})
