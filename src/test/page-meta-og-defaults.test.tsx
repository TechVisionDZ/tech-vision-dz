import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { usePageMeta } from '../lib/usePageMeta'

// Static routes (home, about, contact, app, legal pages...) are not prerendered,
// so their social card is produced by usePageMeta. It used to be the 512px
// favicon; it is now the branded 1200x630 card with explicit dimensions so
// WhatsApp, Facebook and X render a proper large preview instead of a tiny square.

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

function MetaTester({ meta }: { meta: Parameters<typeof usePageMeta>[0] }) {
  usePageMeta(meta)
  return null
}

function readMeta(attribute: 'name' | 'property', key: string): string | null {
  return (
    document.head
      .querySelector(`meta[${attribute}="${key}"]`)
      ?.getAttribute('content') ?? null
  )
}

describe('usePageMeta default Open Graph card', () => {
  it('uses the site wordmark with dimensions on non-article pages', () => {
    render(
      <MetaTester
        meta={{ title: 'حول', description: 'وصف', canonicalPath: '/about' }}
      />,
    )

    expect(readMeta('property', 'og:image')).toMatch(/\/images\/og-brand\.png$/)
    expect(readMeta('property', 'og:image:type')).toBe('image/png')
    expect(readMeta('property', 'og:image:width')).toBe('1200')
    expect(readMeta('property', 'og:image:height')).toBe('630')
    expect(readMeta('property', 'og:image:alt')).toBe('حول')
    expect(readMeta('name', 'twitter:card')).toBe('summary_large_image')
    expect(readMeta('name', 'twitter:image')).toMatch(/\/images\/og-brand\.png$/)
  })

  it('keeps an explicit article cover untouched and adds no fallback dimensions', () => {
    render(
      <MetaTester
        meta={{
          title: 'مقال',
          ogType: 'article',
          ogImage: 'https://cdn.example.com/cover.webp',
        }}
      />,
    )

    expect(readMeta('property', 'og:image')).toBe(
      'https://cdn.example.com/cover.webp',
    )
    expect(readMeta('property', 'og:image:width')).toBeNull()
    expect(readMeta('property', 'og:image:height')).toBeNull()
  })
})
