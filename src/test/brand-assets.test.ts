import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()

function pngSize(file: string): { width: number; height: number } {
  const buffer = readFileSync(resolve(root, file))
  expect(buffer.subarray(1, 4).toString('ascii')).toBe('PNG')
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  }
}

describe('brand assets', () => {
  it('ships theme-aware wordmarks with transparent backgrounds', () => {
    for (const file of ['public/images/logo.png', 'public/images/logo-dark.png']) {
      expect(pngSize(file)).toEqual({ width: 1023, height: 522 })
      const buffer = readFileSync(resolve(root, file))
      const colorType = buffer[25]
      const hasTransparency =
        colorType === 4 || colorType === 6 || buffer.includes(Buffer.from('tRNS'))
      expect(hasTransparency).toBe(true)
    }
  })

  it('ships every responsive wordmark derivative', () => {
    for (const name of ['logo', 'logo-dark']) {
      for (const width of [71, 141, 212]) {
        const file = `public/images/${name}-${width}.webp`
        expect(existsSync(resolve(root, file))).toBe(true)
        expect(readFileSync(resolve(root, file)).length).toBeGreaterThan(0)
      }
    }
  })

  it('ships the favicon and touch icon set at the advertised sizes', () => {
    expect(pngSize('public/favicon.png')).toEqual({ width: 512, height: 512 })
    expect(pngSize('public/favicon-dark.png')).toEqual({ width: 512, height: 512 })
    expect(pngSize('public/apple-touch-icon.png')).toEqual({
      width: 180,
      height: 180,
    })
    for (const size of [16, 32, 48, 64]) {
      expect(pngSize(`public/favicon-${size}x${size}.png`)).toEqual({
        width: size,
        height: size,
      })
    }
    expect(existsSync(resolve(root, 'public/favicon.ico'))).toBe(true)
  })

  it('ships the 1200x630 social card used by the SEO defaults', () => {
    expect(pngSize('public/images/og-brand.png')).toEqual({
      width: 1200,
      height: 630,
    })
  })

  it('points the shell and chrome at the new artwork only', () => {
    const html = readFileSync(resolve(root, 'index.html'), 'utf8')
    expect(html).toContain('/images/og-brand.png')
    expect(html).toContain('content="1200"')
    expect(html).toContain('content="630"')
    expect(html).not.toContain('logo-new')

    for (const file of ['src/components/Header.tsx', 'src/components/Footer.tsx']) {
      const source = readFileSync(resolve(root, file), 'utf8')
      expect(source).toContain('logoPath="/images/logo.png"')
      expect(source).toContain('logoDarkPath="/images/logo-dark.png"')
    }
  })
})
