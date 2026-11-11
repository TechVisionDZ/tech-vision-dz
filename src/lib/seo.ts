// Lightweight JSON-LD structured-data builders. Each function returns a plain
// object to be serialized by usePageMeta's JSON-LD injection. Only fields with
// real, public data are populated — nothing is fabricated.

import type { JsonLd } from './usePageMeta'
import { articleLanguagePath, canonicalUrl } from './origin'
import { DEFAULT_LANGUAGE, type LanguageCode } from './locale'
import type { Article, Author, Category } from '../types'

// ---------------------------------------------------------------------------
// Article description resolution — the RUNTIME counterpart of the build-time
// prerenderer's description logic in scripts/generate-og.mjs.
//
// The prerenderer writes the static <head> of every published article page and
// picks its description as:
//   meta_description -> excerpt -> body -> SITE_DESCRIPTION
// The SPA then reclaims the head on hydration (usePageMeta rebuilds every
// data-seo tag), so if it resolved the description differently the rendered
// DOM would contradict the served HTML (and Google, which executes JS, would
// see a different description than every other crawler).
//
// pickArticleDescription therefore mirrors scripts/generate-og.mjs
// cleanDescription/pickDescription exactly — same preference order, same
// HTML stripping, same whitespace collapsing, same 160-char cap and ellipsis
// truncation — minus the final SITE_DESCRIPTION step: at runtime that last
// fallback is the site-wide description owned by usePageMeta
// (settings.description), so this returns null and lets the caller fall back.
// Keep both implementations in sync; src/test/article-meta-description.test.ts
// asserts the parity.
// ---------------------------------------------------------------------------

// Must stay equal to OG_DESCRIPTION_MAX_LENGTH in scripts/generate-og.mjs.
export const META_DESCRIPTION_MAX_LENGTH = 160

const META_HTML_TAG_RE = /<[^>]*>/g
const META_WHITESPACE_RE = /\s+/g
// Trailing punctuation the prerenderer trims before appending the ellipsis.
const META_TRAILING_SEPARATORS_RE = /[\s,;:.,،؛—–-]+$/

interface ArticleDescriptionSource {
  metaDescription?: string | null
  excerpt?: string | null
  body?: string | null
}

// Mirrors scripts/generate-og.mjs extractPlainText: strips HTML tags, collapses
// every run of whitespace and trims. Returns null for empty/meaningless input.
function extractPlainText(value: string | null | undefined): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const text = value
    .replace(META_HTML_TAG_RE, ' ')
    .replace(META_WHITESPACE_RE, ' ')
    .trim()
  return text || null
}

// Mirrors scripts/generate-og.mjs truncateDescription: caps the text at
// maxLength, trimming trailing separators so the ellipsis never follows
// dangling punctuation.
function truncateDescription(
  text: string,
  maxLength: number = META_DESCRIPTION_MAX_LENGTH,
): string {
  if (text.length <= maxLength) return text
  const cut = text.slice(0, maxLength - 1).replace(META_TRAILING_SEPARATORS_RE, '')
  return `${cut.trim()}…`
}

// Mirrors scripts/generate-og.mjs cleanDescription.
function cleanDescription(value: string | null | undefined): string | null {
  const text = extractPlainText(value)
  return text ? truncateDescription(text) : null
}

// Resolves the article meta/og/twitter/JSON-LD description with the same
// priority chain the prerenderer uses for the served HTML. Returns null when no
// source yields text, in which case callers use the site-wide description.
export function pickArticleDescription(
  source: ArticleDescriptionSource,
): string | null {
  return (
    cleanDescription(source.metaDescription) ||
    cleanDescription(source.excerpt) ||
    cleanDescription(source.body)
  )
}

interface WebSiteOptions {
  name: string
  url: string
}

export function webSiteSchema({ name, url }: WebSiteOptions): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name,
    url,
  }
}

export function organizationSchema(
  name: string,
  url: string,
  logo?: string,
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    url,
    ...(logo ? { logo } : {}),
  }
}

interface NewsArticleOptions {
  title: string
  description?: string
  image?: string
  datePublished?: string
  dateModified?: string
  authorName?: string
  authorUrl?: string
  publisherName: string
  publisherUrl: string
  mainEntityOfPage: string
}

export function newsArticleSchema(opts: NewsArticleOptions): JsonLd {
  const schema: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: opts.title,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': opts.mainEntityOfPage,
    },
    publisher: {
      '@type': 'Organization',
      name: opts.publisherName,
      url: opts.publisherUrl,
    },
  }
  if (opts.description) {
    schema.description = opts.description
  }
  if (opts.image) {
    schema.image = opts.image
  }
  if (opts.datePublished) {
    schema.datePublished = opts.datePublished
  }
  if (opts.dateModified) {
    schema.dateModified = opts.dateModified
  }
  if (opts.authorName) {
    schema.author = {
      '@type': 'Person',
      name: opts.authorName,
      ...(opts.authorUrl ? { url: opts.authorUrl } : {}),
    }
  }
  return schema
}

interface BreadcrumbItem {
  name: string
  path: string
}

export function breadcrumbSchema(items: BreadcrumbItem[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  }
}

export function personSchema(author: Author): JsonLd {
  const schema: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: author.name,
    url: canonicalUrl(`/author/${author.slug}`),
  }
  if (author.avatarUrl) {
    schema.image = author.avatarUrl
  }
  return schema
}

interface SoftwareApplicationOptions {
  name: string
  url: string
  downloadUrl?: string
  softwareVersion: string
  operatingSystem?: string
  applicationCategory?: string
  fileSize?: string
}

export function softwareApplicationSchema(
  opts: SoftwareApplicationOptions,
): JsonLd {
  const schema: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: opts.name,
    url: opts.url,
    applicationCategory: opts.applicationCategory ?? 'NewsApplication',
    operatingSystem: opts.operatingSystem ?? 'Android',
    softwareVersion: opts.softwareVersion,
  }
  if (opts.downloadUrl) {
    schema.downloadUrl = opts.downloadUrl
  }
  if (opts.fileSize) {
    schema.fileSize = opts.fileSize
  }
  schema.offers = {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  }
  return schema
}

export function categoryBreadcrumb(category: Category): JsonLd {
  return breadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: category.name, path: `/category/${category.slug}` },
  ])
}

// `languageCode` must be the language actually rendered: a translation's slug
// only exists under its language prefix, so the unprefixed path would point at
// a URL that 404s in the breadcrumb trail.
export function articleBreadcrumb(
  article: Article,
  category: Category,
  languageCode: LanguageCode = DEFAULT_LANGUAGE,
): JsonLd {
  const items: BreadcrumbItem[] = [
    { name: 'الرئيسية', path: '/' },
  ]
  if (category.slug) {
    items.push({ name: category.name, path: `/category/${category.slug}` })
  }
  items.push({
    name: article.title,
    path: articleLanguagePath(languageCode, article.slug),
  })
  return breadcrumbSchema(items)
}