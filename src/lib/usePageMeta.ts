import { useEffect } from 'react'
import { useSite } from './site'
import { absoluteUrl, getSiteOrigin } from './origin'
import {
  DEFAULT_LANGUAGE,
  htmlLang,
  ogLocaleCode,
  type LanguageCode,
} from './locale'

// Every SEO meta/link/script tag managed by this hook carries this marker so we
// can rebuild the head block on each navigation without leaving stale tags from
// previously visited pages (otherwise a client-side SPA accumulates duplicates).
const SEO_MARKER = 'data-seo'

export interface JsonLd {
  '@context'?: string
  [key: string]: unknown
}

export interface LanguageAlternate {
  languageCode: LanguageCode
  href: string
}

interface PageMeta {
  title?: string
  description?: string
  canonicalPath?: string
  prevPath?: string
  nextPath?: string
  ogImage?: string
  ogType?: string
  twitterCard?: string
  robots?: string
  jsonLd?: JsonLd | JsonLd[]
  /** Active page language code (e.g. 'arq' on the unprefixed URL). */
  languageCode?: LanguageCode
  /** hreflang alternates, including the current URL. */
  alternates?: LanguageAlternate[]
}

// Static routes are not prerendered, so their social card is whatever this
// module writes (plus the index.html baseline). The 1200x630 brand card reads
// far better than the 512px favicon that used to be the fallback. Article pages
// keep the favicon fallback so the runtime head stays byte-consistent with the
// build-time prerenderer (scripts/generate-og.mjs) for coverless articles.
const DEFAULT_OG_IMAGE = '/images/og-brand.png'
const DEFAULT_OG_IMAGE_WIDTH = '1200'
const DEFAULT_OG_IMAGE_HEIGHT = '630'
const ARTICLE_FALLBACK_OG_IMAGE = '/favicon.png'
const ARTICLE_FALLBACK_OG_IMAGE_WIDTH = '512'
const ARTICLE_FALLBACK_OG_IMAGE_HEIGHT = '512'
const NOINDEX_ROBOTS = 'noindex,follow'

async function removeManagedSeo(head: HTMLHeadElement): Promise<void> {
  head.querySelectorAll(`[${SEO_MARKER}="1"]`).forEach((el) => el.remove())
}

function upsertTag(
  head: HTMLHeadElement,
  attribute: 'name' | 'property',
  key: string,
  content: string,
): void {
  let el = head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attribute, key)
    el.setAttribute(SEO_MARKER, '1')
    head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(head: HTMLHeadElement, href: string): void {
  let el = head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    el.setAttribute(SEO_MARKER, '1')
    head.appendChild(el)
  }
  el.href = href
}

function upsertPaginationLink(
  head: HTMLHeadElement,
  rel: 'prev' | 'next',
  path: string | undefined,
): void {
  head.querySelectorAll(`link[rel="${rel}"][${SEO_MARKER}="1"]`).forEach((el) =>
    el.remove(),
  )
  if (!path) return
  const el = document.createElement('link')
  el.rel = rel
  el.setAttribute(SEO_MARKER, '1')
  el.href = absoluteUrl(path)
  head.appendChild(el)
}

function upsertHreflangLinks(
  head: HTMLHeadElement,
  alternates: LanguageAlternate[],
): void {
  head.querySelectorAll(`link[rel="alternate"][hreflang][${SEO_MARKER}="1"]`).forEach(
    (el) => el.remove(),
  )
  for (const alternate of alternates) {
    const el = document.createElement('link')
    el.setAttribute('rel', 'alternate')
    el.setAttribute(SEO_MARKER, '1')
    el.setAttribute('hreflang', htmlLang(alternate.languageCode))
    el.setAttribute('href', absoluteUrl(alternate.href))
    head.appendChild(el)
  }

  // Prefer the source language (Darija) as x-default. Some pages, such as the
  // bilingual legal documents, do not have a Darija variant; for those the
  // first alternate is the page's default entry point.
  const defaultAlt =
    alternates.find((a) => a.languageCode === DEFAULT_LANGUAGE) ??
    alternates.find((a) => a.languageCode === 'ar') ??
    alternates[0]
  if (defaultAlt) {
    const el = document.createElement('link')
    el.setAttribute('rel', 'alternate')
    el.setAttribute(SEO_MARKER, '1')
    el.setAttribute('hreflang', 'x-default')
    el.setAttribute('href', absoluteUrl(defaultAlt.href))
    head.appendChild(el)
  }
}

function injectJsonLd(head: HTMLHeadElement, blocks: JsonLd[]): void {
  for (const block of blocks) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute(SEO_MARKER, '1')
    script.textContent = JSON.stringify(block)
    head.appendChild(script)
  }
}

export function usePageMeta(meta: PageMeta): void {
  const { settings } = useSite()
  const jsonLdSerialized = JSON.stringify(meta.jsonLd ?? null)
  const alternatesSerialized = JSON.stringify(meta.alternates ?? null)

  useEffect(() => {
    const head = document.head
    const siteName = settings.site_name || 'TECH VISION DZ'
    const siteDescription = settings.description || ''
    document.title = meta.title ? `${meta.title} | ${siteName}` : siteName

    removeManagedSeo(head)

    const origin = getSiteOrigin()
    const lang = meta.languageCode ?? DEFAULT_LANGUAGE
    const description = meta.description ? meta.description : siteDescription
    const title = meta.title || siteName
    const ogType = meta.ogType || 'website'
    const isArticle = ogType === 'article'
    // An explicit ogImage (an article cover) is always used as-is; the fallbacks
    // differ only so article heads match the prerendered HTML exactly.
    const usesDefaultImage = !meta.ogImage
    const ogImage = absoluteUrl(
      meta.ogImage ||
        (isArticle ? ARTICLE_FALLBACK_OG_IMAGE : DEFAULT_OG_IMAGE),
    )
    const twitterCard = meta.twitterCard || 'summary_large_image'
    const noIndex = meta.robots === NOINDEX_ROBOTS

    const pageUrl = meta.canonicalPath
      ? `${origin}${meta.canonicalPath}`
      : origin + (window.location?.pathname || '')

    // The document shell is the Arabic site chrome, which keeps its RTL layout
    // on every language route. Locale-specific content marks itself with its
    // own lang/dir (see ArticleView, legal pages) instead of flipping the whole
    // document, which used to mirror the header/footer on /en and /fr pages.
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'

    upsertTag(head, 'name', 'description', description)
    upsertTag(head, 'property', 'og:type', ogType)
    upsertTag(head, 'property', 'og:site_name', siteName)
    upsertTag(head, 'property', 'og:locale', ogLocaleCode(lang))
    upsertTag(head, 'property', 'og:title', title)
    upsertTag(head, 'property', 'og:description', description)
    upsertTag(head, 'property', 'og:url', pageUrl)
    upsertTag(head, 'property', 'og:image', ogImage)
    upsertTag(head, 'property', 'og:image:alt', title)
    if (usesDefaultImage) {
      upsertTag(head, 'property', 'og:image:type', 'image/png')
      upsertTag(
        head,
        'property',
        'og:image:width',
        isArticle ? ARTICLE_FALLBACK_OG_IMAGE_WIDTH : DEFAULT_OG_IMAGE_WIDTH,
      )
      upsertTag(
        head,
        'property',
        'og:image:height',
        isArticle ? ARTICLE_FALLBACK_OG_IMAGE_HEIGHT : DEFAULT_OG_IMAGE_HEIGHT,
      )
    }

    upsertTag(head, 'name', 'twitter:card', twitterCard)
    upsertTag(head, 'name', 'twitter:title', title)
    upsertTag(head, 'name', 'twitter:description', description)
    upsertTag(head, 'name', 'twitter:image', ogImage)

    if (alternatesSerialized && alternatesSerialized !== 'null' && alternatesSerialized !== '[]') {
      const parsed = JSON.parse(alternatesSerialized) as LanguageAlternate[]
      upsertHreflangLinks(head, parsed)
    }

    if (meta.robots) {
      upsertTag(head, 'name', 'robots', meta.robots)
    }

    if (meta.canonicalPath && !noIndex) {
      upsertCanonical(head, `${origin}${meta.canonicalPath}`)
    }
    upsertPaginationLink(head, 'prev', meta.prevPath)
    upsertPaginationLink(head, 'next', meta.nextPath)

    if (jsonLdSerialized && jsonLdSerialized !== 'null') {
      const parsed = JSON.parse(jsonLdSerialized) as JsonLd | JsonLd[]
      injectJsonLd(head, Array.isArray(parsed) ? parsed : [parsed])
    }
  }, [
    meta.title,
    meta.description,
    meta.canonicalPath,
    meta.ogImage,
    meta.ogType,
    meta.twitterCard,
    meta.robots,
    meta.languageCode,
    meta.prevPath,
    meta.nextPath,
    jsonLdSerialized,
    alternatesSerialized,
    settings.site_name,
    settings.description,
  ])
}
