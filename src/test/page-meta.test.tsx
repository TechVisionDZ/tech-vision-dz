import { afterEach, describe, expect, it } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { usePageMeta } from '../lib/usePageMeta'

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
  return document.head.querySelector(`meta[${attribute}="${key}"]`)?.getAttribute(
    'content',
  ) ?? null
}

describe('usePageMeta (multilingual)', () => {
  it('adopts the SEO language code and direction for the source language', () => {
    render(<MetaTester meta={{ title: 'عنوان', languageCode: 'arq' }} />)
    expect(document.documentElement.lang).toBe('ar-DZ')
    expect(document.documentElement.dir).toBe('rtl')
    expect(readMeta('property', 'og:locale')).toBe('ar_DZ')
    expect(document.title).toBe('عنوان | TECH VISION DZ')
  })

  it('uses the plain codes and directions for target languages', () => {
    render(<MetaTester meta={{ title: 'Title', languageCode: 'en' }} />)
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(readMeta('property', 'og:locale')).toBe('en_US')

    cleanup()
    document.head.innerHTML = ''
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')

    render(<MetaTester meta={{ title: 'Titre', languageCode: 'fr' }} />)
    expect(document.documentElement.lang).toBe('fr')
    expect(readMeta('property', 'og:locale')).toBe('fr_FR')

    cleanup()
    document.head.innerHTML = ''
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')

    render(<MetaTester meta={{ title: 'عنوان', languageCode: 'ar' }} />)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(readMeta('property', 'og:locale')).toBe('ar')
  })

  it('emits hreflang alternates and x-default pointing at the source URL', () => {
    render(
      <MetaTester
        meta={{
          languageCode: 'en',
          alternates: [
            { languageCode: 'arq', href: '/article/hello-world/' },
            { languageCode: 'en', href: '/en/article/hello-world/' },
            { languageCode: 'fr', href: '/fr/article/bonjour-monde/' },
          ],
        }}
      />,
    )
    const links = Array.from(
      document.head.querySelectorAll('link[rel="alternate"][hreflang]'),
    )
    const hrefFor = (suffix: string): string | null => {
      const el = links.find((n) =>
        n.getAttribute('href')?.endsWith(suffix),
      )
      return el?.getAttribute('hreflang') ?? null
    }
    expect(hrefFor('/article/hello-world/')).toBe('ar-DZ')
    expect(hrefFor('/en/article/hello-world/')).toBe('en')
    expect(hrefFor('/fr/article/bonjour-monde/')).toBe('fr')
    expect(
      Array.from(links).some(
        (el) =>
          el.getAttribute('hreflang') === 'x-default' &&
          el.getAttribute('href')?.endsWith('/article/hello-world/'),
      ),
    ).toBe(true)
  })

  it('emits a canonical link when a canonical path is provided', () => {
    render(<MetaTester meta={{ canonicalPath: '/article/hello-world/' }} />)
    expect(
      document.head.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toContain('/article/hello-world/')
  })
})