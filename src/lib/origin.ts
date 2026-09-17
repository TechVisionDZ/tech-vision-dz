// Resolves the site origin used for canonical URLs, Open Graph images, and
// structured data. VITE_SITE_URL is the single source of truth for the site
// origin once configured (production should set the final .com domain). When
// it is not set, we fall back to the current `window.location.origin` so local
// development (e.g. http://localhost:5173) keeps working without any config.
// Falls back to an empty string outside a browser (SSR/prerender/tests).
//
// Vite inlines VITE_SITE_URL (read from `.env.local` during a local build)
// into the production bundle. To keep production canonical/OG/JSON-LD URLs
// aligned with the deployed hostname, a localhost/dev origin is ignored in a
// production build and the live `window.location.origin` is used instead.
import { DEFAULT_LANGUAGE, type LanguageCode } from './locale'

const FALLBACK_ORIGIN = ''

const LOCAL_ORIGIN_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

function isLocalOrigin(url: string): boolean {
  try {
    return LOCAL_ORIGIN_HOSTNAMES.has(new URL(url).hostname)
  } catch {
    return false
  }
}

interface ImportMetaEnv {
  VITE_SITE_URL?: string
  PROD?: boolean
  [key: string]: unknown
}

interface ImportMetaWithEnv {
  env?: ImportMetaEnv
}

export function getSiteOrigin(): string {
  const meta = import.meta as unknown as ImportMetaWithEnv
  const envUrl = meta.env?.VITE_SITE_URL
  if (typeof envUrl === 'string' && envUrl.trim()) {
    const url = envUrl.trim().replace(/\/+$/, '')
    if (!meta.env?.PROD || !isLocalOrigin(url)) {
      return url
    }
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return FALLBACK_ORIGIN
}

// Builds an absolute URL from a path (or passthrough URL) using the configured
// site origin. Cover images from Supabase storage are already absolute URLs and
// pass through unchanged.
export function absoluteUrl(value: string): string {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    return value
  }
  const origin = getSiteOrigin()
  if (!origin) {
    return value
  }
  return `${origin}${value.startsWith('/') ? value : `/${value}`}`
}

export function articleUrl(slug: string): string {
  return articleLanguageUrl(DEFAULT_LANGUAGE, slug)
}

// Per-language article URL. The source language (Algerian Darija) keeps the
// unprefixed canonical URL `/article/<slug>/`; every other language gets
// `/ar|en|fr/article/<slug>/`. All article URLs use the trailing-slash form so
// they match the prerendered page served directly by Workers assets; the
// no-slash form remains a legacy alias handled by Cloudflare's
// directory-index redirect.
export function articleLanguageUrl(
  languageCode: LanguageCode,
  slug: string,
): string {
  const origin = getSiteOrigin()
  const path =
    languageCode === DEFAULT_LANGUAGE
      ? `/article/${slug}/`
      : `/${languageCode}/article/${slug}/`
  return origin ? `${origin}${path}` : path
}

export function canonicalUrl(canonicalPath: string): string {
  return absoluteUrl(canonicalPath)
}
