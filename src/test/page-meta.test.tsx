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
  it('keeps the Arabic chrome direction for the source language', () => {
    render(<MetaTester meta={{ title: 'عنوان', languageCode: 'arq' }} />)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(readMeta('property', 'og:locale')).toBe('ar_DZ')
    expect(document.title).toBe('عنوان | TECH VISION DZ')
  })

  it('keeps the Arabic chrome direction while publishing target-language metadata', () => {
    render(<MetaTester meta={{ title: 'Title', languageCode: 'en' }} />)
    // The document shell is the Arabic site chrome on every route; translated
    // content carries its own lang/dir instead (ArticleView, legal pages).
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(readMeta('property', 'og:locale')).toBe('en_US')

    cleanup()
    document.head.innerHTML = ''
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')

    render(<MetaTester meta={{ title: 'Titre', languageCode: 'fr' }} />)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(readMeta('property', 'og:locale')).toBe('fr_FR')

    cleanup()
    document.head.innerHTML = ''
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')

    render(<MetaTester meta={{ title: 'عنوان', languageCode: 'ar' }} />)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(readMeta('property', 'og:locale')).toBe('ar')

    cleanup()
    document.head.innerHTML = ''
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')

    render(<MetaTester meta={{ title: 'Заголовок', languageCode: 'ru' }} />)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(readMeta('property', 'og:locale')).toBe('ru_RU')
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
            { languageCode: 'ru', href: '/ru/article/privet-mir/' },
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
    expect(hrefFor('/ru/article/privet-mir/')).toBe('ru')
    expect(
      Array.from(links).some(
        (el) =>
          el.getAttribute('hreflang') === 'x-default' &&
          el.getAttribute('href')?.endsWith('/article/hello-world/'),
      ),
    ).toBe(true)
  })

  it('falls back to the first alternate for x-default when the source language is absent', () => {
    render(
      <MetaTester
        meta={{
          languageCode: 'ar',
          alternates: [
            { languageCode: 'ar', href: '/terms' },
            { languageCode: 'en', href: '/terms?lang=en' },
          ],
        }}
      />,
    )
    const links = Array.from(
      document.head.querySelectorAll('link[rel="alternate"][hreflang]'),
    )
    const xDefault = links.find(
      (el) => el.getAttribute('hreflang') === 'x-default',
    )
    expect(xDefault?.getAttribute('href')).toContain('/terms')
  })

  it('emits a canonical link when a canonical path is provided', () => {
    render(<MetaTester meta={{ canonicalPath: '/article/hello-world/' }} />)
    expect(
      document.head.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toContain('/article/hello-world/')
  })

  it('emits one absolute homepage canonical matching og:url', () => {
    render(
      <MetaTester
        meta={{
          title: 'الرئيسية',
          description: 'أحدث الأخبار',
          canonicalPath: '/',
        }}
      />,
    )

    const canonicals = document.head.querySelectorAll('link[rel="canonical"]')
    const ogUrls = document.head.querySelectorAll('meta[property="og:url"]')
    const canonical = canonicals.item(0)?.getAttribute('href')

    expect(canonicals).toHaveLength(1)
    expect(ogUrls).toHaveLength(1)
    expect(canonical).toMatch(/^https?:\/\/[^/]+\/$/)
    expect(ogUrls.item(0)?.getAttribute('content')).toBe(canonical)
  })

  it('emits reciprocal prev/next pagination links for listing pages', () => {
    render(
      <MetaTester
        meta={{
          canonicalPath: '/category/tech',
          prevPath: '/category/tech',
          nextPath: '/category/tech?page=3',
        }}
      />,
    )
    expect(
      document.head.querySelector('link[rel="prev"]')?.getAttribute('href'),
    ).toContain('/category/tech')
    expect(
      document.head.querySelector('link[rel="next"]')?.getAttribute('href'),
    ).toContain('/category/tech?page=3')
  })
})