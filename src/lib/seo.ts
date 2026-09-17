// Lightweight JSON-LD structured-data builders. Each function returns a plain
// object to be serialized by usePageMeta's JSON-LD injection. Only fields with
// real, public data are populated — nothing is fabricated.

import type { JsonLd } from './usePageMeta'
import { canonicalUrl } from './origin'
import type { Article, Author, Category } from '../types'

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
  downloadUrl: string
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
    downloadUrl: opts.downloadUrl,
    applicationCategory: opts.applicationCategory ?? 'NewsApplication',
    operatingSystem: opts.operatingSystem ?? 'Android',
    softwareVersion: opts.softwareVersion,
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

export function articleBreadcrumb(article: Article, category: Category): JsonLd {
  const items: BreadcrumbItem[] = [
    { name: 'الرئيسية', path: '/' },
  ]
  if (category.slug) {
    items.push({ name: category.name, path: `/category/${category.slug}` })
  }
  items.push({ name: article.title, path: `/article/${article.slug}/` })
  return breadcrumbSchema(items)
}