import { describe, expect, it } from 'vitest'
import indexCss from '../index.css?raw'

// WCAG AA: 4.5:1 for normal text, 3:1 for large text, UI components and focus
// indicators. These tests read the real token values out of index.css so a
// palette change cannot silently drop below the floor.

function themeBlock(selector: string): Record<string, string> {
  const escaped = selector.replace(/[[\]]/g, '\\$&')
  const match = new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(indexCss)
  if (!match) {
    throw new Error(`missing theme block ${selector}`)
  }
  const tokens: Record<string, string> = {}
  for (const declaration of match[1].matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    tokens[declaration[1]] = declaration[2].trim()
  }
  return tokens
}

function hasBlock(selector: string): boolean {
  const escaped = selector.replace(/[[\]]/g, '\\$&')
  return new RegExp(`${escaped}\\s*\\{`).test(indexCss)
}

function rgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16)) as [
    number,
    number,
    number,
  ]
}

function luminance(color: string): number {
  const channels = rgb(color).map((channel) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground)
  const b = luminance(background)
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return (hi + 0.05) / (lo + 0.05)
}

// Approximate a translucent status tint over an opaque surface, which is what
// `.contact-form__message--success` and friends actually paint.
function blend(foreground: string, alpha: number, background: string): string {
  const overlay = rgb(foreground)
  const base = rgb(background)
  const mixed = overlay.map((value, index) =>
    Math.round(value * alpha + base[index] * (1 - alpha)),
  )
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`
}

const THEMES = hasBlock("[data-theme='light']")
  ? ([
      { name: 'dark', selector: ':root' },
      { name: 'light', selector: "[data-theme='light']" },
    ] as const)
  : ([
      { name: 'light', selector: ':root' },
      { name: 'dark', selector: "[data-theme='dark']" },
    ] as const)

for (const theme of THEMES) {
  describe(`${theme.name} theme contrast`, () => {
    const tokens = themeBlock(theme.selector)
    const surfaces = [
      tokens['color-bg'],
      tokens['color-bg-alt'],
      tokens['color-surface'],
      tokens['color-surface-2'],
    ]

    it.each([
      'color-text',
      'color-text-muted',
      'color-text-faint',
      'color-heading',
      'color-link',
      'color-primary',
    ])('%s clears 4.5:1 on every surface', (token) => {
      for (const surface of surfaces) {
        expect(
          contrast(tokens[token], surface),
          `${token} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    })

    it('accent text clears 4.5:1 on the page background', () => {
      expect(contrast(tokens['color-accent'], tokens['color-bg'])).toBeGreaterThanOrEqual(4.5)
      expect(
        contrast(tokens['color-accent'], tokens['color-surface']),
      ).toBeGreaterThanOrEqual(4.5)
    })

    it('white text on filled brand surfaces clears 4.5:1', () => {
      const stops = (tokens['gradient-wave-1'] ?? tokens['gradient-brand'] ?? '').match(/#[0-9a-f]{6}/gi) ?? []
      expect(stops.length).toBeGreaterThanOrEqual(2)
      for (const stop of stops) {
        expect(contrast('#ffffff', stop), `white on ${stop}`).toBeGreaterThanOrEqual(4.5)
      }
      for (const token of ['color-primary-strong', 'color-primary-hover']) {
        expect(
          contrast(tokens['color-primary-contrast'], tokens[token]),
          `white on ${token}`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    })

    it('accent fill labels clear 4.5:1', () => {
      expect(
        contrast(tokens['color-on-accent'], tokens['color-accent']),
      ).toBeGreaterThanOrEqual(4.5)
    })

    it('status text clears 4.5:1 on its tinted background', () => {
      const surface = tokens['color-surface']
      expect(
        contrast(tokens['color-success'], blend('#22c55e', 0.12, surface)),
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrast(tokens['color-danger'], blend('#f43f5e', 0.1, surface)),
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrast(tokens['color-warning'], blend('#f59e0b', 0.12, surface)),
      ).toBeGreaterThanOrEqual(4.5)
    })

    it('the focus ring clears 3:1 against the page and surfaces', () => {
      for (const surface of surfaces) {
        expect(
          contrast(tokens['color-focus'], surface),
          `focus on ${surface}`,
        ).toBeGreaterThanOrEqual(3)
      }
    })
  })
}
