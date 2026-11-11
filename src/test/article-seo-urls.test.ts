import { describe, expect, it } from 'vitest'
import type { Article, Author, Category } from '../types'
import { articleUrl, articleLanguageUrl, getSiteOrigin } from '../lib/origin'
import {
  articleBreadcrumb,
  categoryBreadcrumb,
  personSchema,
} from '../lib/seo'

const CATEGORY: Category = { slug: 'tech', name: 'Tech', description: '' }
const AUTHOR: Author = { slug: 'writer', name: 'Writer', role: 'r', bio: '' }

function minimalArticle(extra: Partial<Article> = {}): Article {
  return {
    id: 'id',
    slug: 'test-article',
    title: 'Test Article',
    excerpt: '',
    coverImage: '',
    publishedAt: '',
    tags: [],
    readingTimeMinutes: 1,
    content: [],
    category: { ...CATEGORY },
    author: { ...AUTHOR },
    ...extra,
  }
}

describe('article SEO URLs (trailing-slash)', () => {
  const origin = getSiteOrigin()

  it('articleUrl produces a trailing-slash URL', () => {
    expect(articleUrl('my-slug')).toBe(`${origin}/article/my-slug/`)
    expect(articleUrl('my-slug').endsWith('/article/my-slug')).toBe(false)
  })

  it('source articleLanguageUrl uses an unprefixed trailing-slash path', () => {
    expect(articleLanguageUrl('arq', 'my-slug')).toBe(
      `${origin}/article/my-slug/`,
    )
  })

  it('translated articleLanguageUrl uses a language-prefixed trailing-slash path', () => {
    expect(articleLanguageUrl('en', 'my-slug')).toBe(
      `${origin}/en/article/my-slug/`,
    )
    expect(articleLanguageUrl('ar', 'my-slug')).toBe(
      `${origin}/ar/article/my-slug/`,
    )
    expect(articleLanguageUrl('fr', 'my-slug')).toBe(
      `${origin}/fr/article/my-slug/`,
    )
    expect(articleLanguageUrl('ru', 'my-slug')).toBe(
      `${origin}/ru/article/my-slug/`,
    )
  })

  it('no-slash article URL form is never emitted by origin helpers', () => {
    expect(articleUrl('slug').endsWith('/article/slug')).toBe(false)
    expect(articleLanguageUrl('arq', 'slug').endsWith('/article/slug')).toBe(
      false,
    )
    expect(articleLanguageUrl('en', 'slug').endsWith('/en/article/slug')).toBe(
      false,
    )
  })

  it('articleBreadcrumb emits a trailing-slash article URL in JSON-LD', () => {
    const jsonLd = articleBreadcrumb(minimalArticle(), { ...CATEGORY })
    const items = (jsonLd.itemListElement ?? []) as {
      name: string
      item: string
    }[]
    const articleItem = items.find((i) => i.name === 'Test Article')
    expect(articleItem).toBeDefined()
    expect(articleItem!.item.endsWith('/article/test-article/')).toBe(true)
    expect(articleItem!.item.endsWith('/article/test-article')).toBe(false)
  })

  it('articleBreadcrumb follows the rendered language for translated slugs', () => {
    const jsonLd = articleBreadcrumb(minimalArticle(), { ...CATEGORY }, 'en')
    const items = (jsonLd.itemListElement ?? []) as {
      name: string
      item: string
    }[]
    const articleItem = items.find((i) => i.name === 'Test Article')
    expect(articleItem!.item.endsWith('/en/article/test-article/')).toBe(true)
  })

  it('categoryBreadcrumb does not emit a trailing slash on category URLs', () => {
    const jsonLd = categoryBreadcrumb({ ...CATEGORY })
    const items = (jsonLd.itemListElement ?? []) as {
      name: string
      item: string
    }[]
    const catItem = items.find((i) => i.name === 'Tech')
    expect(catItem).toBeDefined()
    expect(catItem!.item.endsWith('/category/tech')).toBe(true)
    expect(catItem!.item).not.toContain('/category/tech/')
  })

  it('personSchema does not emit a trailing slash on author URLs', () => {
    const jsonLd = personSchema({ ...AUTHOR })
    const url = String(jsonLd.url)
    expect(url.endsWith('/author/writer')).toBe(true)
    expect(url).not.toContain('/author/writer/')
  })
})