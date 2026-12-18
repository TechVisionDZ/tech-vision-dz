#!/usr/bin/env node
// Build-time generator for public/sitemap.xml.
//
// The front-end is a static Vite SPA with no server, so a true runtime sitemap
// is not possible from the client. This script emits an XML sitemap for the
// public, indexable routes using the production site origin so the file can
// never be deployed with localhost URLs.
//
// Origin precedence (high to low):
//   1. process.env.VITE_SITE_URL                 — explicit deploy/CI env var
//   2. .env.production.local / .env.production   — explicit production env file
//   3. https://techvisiondz.com                  — hardcoded production default
//
// `.env.local` (which holds the local dev origin http://localhost:5173) is
// intentionally NOT consulted when resolving the ORIGIN. Even when this step
// runs on a developer machine that has `.env.local` present, the sitemap
// always resolves to the production domain.
//
// Dynamic content is appended at build time from Supabase using the public,
// publishable (anon) key only — never the service-role secret. The dynamic
// phase is fail-safe: if credentials are missing or any query fails, an
// existing sitemap is preserved untouched (so an offline build can never
// replace thousands of real URLs with a tiny static-only file). Only when no
// usable sitemap exists yet does the script write a static-only bootstrap, so
// `npm run sitemap` and `npm run build` can never fail because the data source
// is unavailable.
//
// Usage:
//   npm run sitemap

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'sitemap.xml')

// The final production origin. Sitemaps are always generated against this
// domain unless an explicit production VITE_SITE_URL is provided (env var or
// .env.production file). Never read from `.env.local`, which is the local dev
// origin (localhost) and belongs only to development.
const PRODUCTION_ORIGIN = 'https://techvisiondz.com'

// Languages. The source language is ALGERIAN DARIJA ('arq'); 'ar' is Modern
// Standard Arabic, 'en' English, 'fr' French and 'ru' Russian. Only
// columns/rows in a 'completed' translation status are eligible for sitemap
// URLs and hreflang alternates.
const SOURCE_LANGUAGE = 'arq'
const SEO_LANGUAGE = { arq: 'ar-DZ', ar: 'ar', en: 'en', fr: 'fr', ru: 'ru' }

// DB codes are internal. hreflang requires valid ISO 639-1 (+ optional region);
// 'arq' maps to 'ar-DZ'. Returns null for any language we do not emit.
function seoHreflang(code) {
  return SEO_LANGUAGE[code] ?? null
}

// Source (Darija) articles keep the unprefixed canonical URL so existing URLs
// stay byte-identical under the trailing-slash form; every other language gets
// a /<code>/article/<slug>/ path. Article URLs use the trailing-slash form that
// matches the prerendered page served directly by Workers assets (the no-slash
// form remains a legacy alias redirect).
function articlePath(code, slug) {
  return code === SOURCE_LANGUAGE
    ? `/article/${slug}/`
    : `/${code}/article/${slug}/`
}

function readEnvFile(fileName) {
  const path = join(ROOT, fileName)
  if (!existsSync(path)) return null
  const content = readFileSync(path, 'utf8')
  const match = content.match(/^VITE_SITE_URL\s*=\s*(.+)$/m)
  if (!match) return null
  return match[1].trim().replace(/^["']|["']$/g, '')
}

// Reads a single KEY from a given env file. Used only for the public
// (publishable) Supabase credentials, mirroring how the project reads
// VITE_SITE_URL from production env files.
function readEnvValue(fileName, key) {
  const path = join(ROOT, fileName)
  if (!existsSync(path)) return null
  const content = readFileSync(path, 'utf8')
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = content.match(new RegExp(`^${escaped}\\s*=\\s*(.+)$`, 'm'))
  if (!match) return null
  return match[1].trim().replace(/^["']|["']$/g, '')
}

function resolveOrigin() {
  const env = process.env.VITE_SITE_URL
  if (env && env.trim()) return env.trim().replace(/\/+$/, '')
  const prodFile =
    readEnvFile('.env.production.local') || readEnvFile('.env.production')
  if (prodFile) return prodFile.replace(/\/+$/, '')
  return PRODUCTION_ORIGIN
}

// Public, indexable routes. These intentionally exclude admin, auth, account,
// recovery, 404, and any query-string/session URLs.
const STATIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/news', changefreq: 'daily', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.5' },
  { path: '/contact', changefreq: 'monthly', priority: '0.5' },
  { path: '/sources', changefreq: 'monthly', priority: '0.5' },
  { path: '/app', changefreq: 'monthly', priority: '0.5' },
  { path: '/app/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/app/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/prayer-times', changefreq: 'daily', priority: '0.6' },
  // NOOR is a separate Android app. These canonical paths are intentionally
  // capitalised and mirror src/lib/noor-routes.ts; do not normalise them.
  { path: '/Noor', changefreq: 'monthly', priority: '0.6' },
  { path: '/Noor/Privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/Noor/Terms', changefreq: 'yearly', priority: '0.3' },
  // Notey is the newest official Android app. Capitalised paths mirror
  // src/lib/notey-routes.ts; do not normalise them.
  { path: '/Notey', changefreq: 'monthly', priority: '0.6' },
  { path: '/Notey/Privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/Notey/Terms', changefreq: 'yearly', priority: '0.3' },
  // Techy Player is an official Android media player app. Capitalised paths mirror
  // src/lib/techy-player-routes.ts; do not normalise them.
  { path: '/TechyPlayer', changefreq: 'monthly', priority: '0.6' },
  { path: '/TechyPlayer/Privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/TechyPlayer/Terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/copyright-policy', changefreq: 'yearly', priority: '0.3' },
]

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// Formats a PostgREST timestamp as an ISO date (YYYY-MM-DD) for <lastmod>, or
// returns null when the value is missing/invalid. Never invents dates.
function lastmodDate(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().slice(0, 10)
}

// Picks the source-language slug from a translation rows array. The
// translation arrays come back as [{ language_code, slug }]. Returns null when
// there is no source row, so only valid source-language taxonomy URLs are ever
// produced.
function sourceSlug(translations) {
  if (!Array.isArray(translations)) return null
  const row = translations.find((item) => item?.language_code === SOURCE_LANGUAGE)
  return row?.slug || null
}

// Returns all completed translations as [{ code, slug }] with a valid slug.
function completedTranslations(translations) {
  if (!Array.isArray(translations)) return []
  return translations
    .filter(
      (item) =>
        item?.language_code &&
        item.status === 'completed' &&
        item.slug,
    )
    .map((item) => ({ code: item.language_code, slug: item.slug }))
}

function buildXml(origin, routes) {
  const seenLocs = new Set()
  const entries = routes
    .map((route) => {
      const loc = `${origin}${xmlEscape(route.path)}`
      if (seenLocs.has(loc)) {
        return null
      }
      seenLocs.add(loc)

      const lastmod = route.lastmod
        ? `\n    <lastmod>${route.lastmod}</lastmod>`
        : ''
      const alternates = Array.isArray(route.alternates)
        ? '\n' +
          route.alternates
            .map(
              (a) =>
                `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${origin}${xmlEscape(a.path)}" />`,
            )
            .join('\n')
        : ''
      return `  <url>
    <loc>${loc}</loc>${lastmod}${alternates}
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
    })
    .filter((entry) => entry !== null)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`
}

function compareSlugs(a, b) {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

// ---- last-known-good protection -------------------------------------------

// Reads the current on-disk sitemap. Returns null when it does not exist or
// cannot be read; the caller treats that as "nothing to protect".
function readExistingSitemap() {
  if (!existsSync(OUT)) return null
  try {
    return readFileSync(OUT, 'utf8')
  } catch {
    return null
  }
}

// A complete last-known-good sitemap must have a substantial volume of URLs (>= 500)
// and contain article paths. A sitemap containing only static routes or a few article URLs
// does not qualify as a complete last-known-good sitemap.
export function isUsableSitemap(content) {
  if (typeof content !== 'string' || content.length === 0) return false
  if (!content.includes('<urlset')) return false
  if (!/<loc>\s*https?:\/\/[^<\s]+\s*<\/loc>/.test(content)) return false
  const urlCount = countSitemapUrls(content)
  const hasArticles = content.includes('/article/')
  return urlCount >= 500 && hasArticles
}

function countSitemapUrls(content) {
  if (typeof content !== 'string') return 0
  return (content.match(/<loc>/g) ?? []).length
}

// Decides whether the generator may write the sitemap. When Supabase content
// is unavailable, an existing usable sitemap is preserved (write = false).
// If Supabase content is available but generatedCount is suspiciously small (e.g. < 500
// or < 80% of existing) while an existing usable sitemap has >= 500 URLs, treat as an
// incomplete/partial fetch and preserve the existing sitemap.
export function decideSitemapWrite({ dynamicAvailable, generatedCount = 0, existingContent }) {
  const existingUsable = isUsableSitemap(existingContent)
  const existingUrlCount = countSitemapUrls(existingContent)

  if (dynamicAvailable) {
    if (existingUsable && existingUrlCount >= 500 && (generatedCount < 500 || generatedCount < existingUrlCount * 0.8)) {
      return { write: false, bootstrap: false, preserve: true }
    }
    return { write: true, bootstrap: false, preserve: false }
  }

  if (existingUsable) {
    return { write: false, bootstrap: false, preserve: true }
  }

  return { write: true, bootstrap: true, preserve: false }
}

// Fetches dynamic public content from Supabase using the publishable (anon)
// key and builds the sitemap routes for it:
//   - /article/<slug>/ + /ar|en|fr|ru/article/<slug>/ completed translations of
//                                                     published articles (slash
//                                                     form)
//   - /category/<slug>       active categories that have >= 1 published article
//   - /tag/<slug>            active tags that have >= 1 published article
//   - /author/<slug>         active authors that have >= 1 published article
//
// Empty category/tag/author pages are excluded (their URLs would point to
// indexable pages with no content). Anonymously public reads only; RLS
// already restricts articles to status='published' and taxonomy to
// is_active=true, and the explicit filters mirror the app's public queries.
async function loadDynamicRoutes() {
  const url =
    process.env.VITE_SUPABASE_URL ||
    readEnvValue('.env.local', 'VITE_SUPABASE_URL') ||
    readEnvValue('.env', 'VITE_SUPABASE_URL')
  const key =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    readEnvValue('.env.local', 'VITE_SUPABASE_PUBLISHABLE_KEY') ||
    readEnvValue('.env', 'VITE_SUPABASE_PUBLISHABLE_KEY')

  if (!url || !key) return null

  const supabase = createClient(url, key)

  // Public (anon) reads only; no service-role access. supabase-js surfaces
  // failures as `{ error }` on the result, so every read is checked explicitly
  // and any error is raised to trigger the fail-open static-only fallback.
  const [articleRead, categoryRead, tagRead, authorRead] = await Promise.all([
    supabase
      .from('articles')
      .select(
        'id, published_at, updated_at, category_id, author_id, article_translations(language_code, slug, status), article_tags(tags(id))',
      )
      .eq('status', 'published'),
    supabase
      .from('categories')
      .select('id, category_translations(language_code, slug)')
      .eq('is_active', true)
      .order('sort_order'),
    supabase
      .from('tags')
      .select('id, tag_translations(language_code, slug)')
      .eq('is_active', true)
      .order('sort_order'),
    supabase
      .from('public_authors')
      .select('id, author_translations')
      .eq('is_active', true),
  ])

  for (const [label, read] of [
    ['articles', articleRead],
    ['categories', categoryRead],
    ['tags', tagRead],
    ['authors', authorRead],
  ]) {
    if (read.error) {
      throw new Error(
        `${label} query failed: ${read.error.message ?? 'unknown error'}`,
      )
    }
  }

  const articleRows = articleRead.data ?? []
  const categoryRows = categoryRead.data ?? []
  const tagRows = tagRead.data ?? []
  const authorRows = authorRead.data ?? []

  // ---- Articles -----------------------------------------------------------
  const articleRoutes = []
  const categoryIds = new Set()
  const authorIds = new Set()
  const tagIds = new Set()

  for (const article of articleRows ?? []) {
    const translations = completedTranslations(article.article_translations)
    if (translations.length === 0) continue
    // Only languages we actually emit may become sitemap URLs.
    const emit = translations.filter((t) => seoHreflang(t.code) !== null)
    if (emit.length === 0) continue

    const alternates = emit
      .filter((t) => t.slug)
      .map((t) => ({
        hreflang: seoHreflang(t.code),
        path: articlePath(t.code, t.slug),
      }))
    if (alternates.length === 0) continue

    const source = emit.find((t) => t.code === SOURCE_LANGUAGE)
    const lastmod = lastmodDate(article.updated_at)
    for (const t of emit) {
      if (!t.slug) continue
      articleRoutes.push({
        path: articlePath(t.code, t.slug),
        changefreq: 'daily',
        priority: '0.9',
        lastmod,
        publishedAt: article.published_at ?? '',
        sortSlug: t.slug,
        alternates,
      })
    }

    if (article.category_id) categoryIds.add(article.category_id)
    if (article.author_id) authorIds.add(article.author_id)
    if (source) {
      for (const link of article.article_tags ?? []) {
        if (link?.tags?.id) tagIds.add(link.tags.id)
      }
    }
  }

  // Newest articles first; ties broken deterministically by slug.
  articleRoutes.sort((a, b) => {
    const byDate = b.publishedAt.localeCompare(a.publishedAt)
    if (byDate !== 0) return byDate
    return compareSlugs(a.sortSlug, b.sortSlug)
  })

  // ---- Categories / tags / authors (only those with published articles) ---
  const taxonomyRoutes = (rows, referencedIds, prefix, changefreq, priority, translationsKey) =>
    rows
      .filter((row) => referencedIds.has(row.id))
      .map((row) => ({
        slug: sourceSlug(row[translationsKey]),
        ...row,
      }))
      .filter((row) => row.slug !== null)
      .map(({ slug }) => ({
        path: `/${prefix}/${slug}`,
        changefreq,
        priority,
        sortSlug: slug,
      }))
      .sort((a, b) => compareSlugs(a.sortSlug, b.sortSlug))

  const categoryRoutes = taxonomyRoutes(
    categoryRows,
    categoryIds,
    'category',
    'daily',
    '0.8',
    'category_translations',
  )
  const tagRoutes = taxonomyRoutes(
    tagRows,
    tagIds,
    'tag',
    'weekly',
    '0.5',
    'tag_translations',
  )
  const authorRoutes = taxonomyRoutes(
    authorRows,
    authorIds,
    'author',
    'weekly',
    '0.5',
    'author_translations',
  )

  return {
    routes: [...articleRoutes, ...categoryRoutes, ...tagRoutes, ...authorRoutes],
    counts: {
      articles: articleRoutes.length,
      categories: categoryRoutes.length,
      tags: tagRoutes.length,
      authors: authorRoutes.length,
    },
  }
}

async function main() {
  const origin = resolveOrigin()
  if (!origin) {
    console.warn(
      '[sitemap] VITE_SITE_URL is not configured; skipping sitemap generation.',
    )
    process.exit(0)
  }

  const routes = [...STATIC_ROUTES]
  const seenPaths = new Set(routes.map((route) => route.path))
  let counts = null
  let dynamicAvailable = false
  let failureReason = null

  try {
    const dynamic = await loadDynamicRoutes()
    if (dynamic) {
      dynamicAvailable = true
      // Deduplicate against static routes and within the dynamic set.
      for (const route of dynamic.routes) {
        if (seenPaths.has(route.path)) continue
        seenPaths.add(route.path)
        routes.push(route)
      }
      counts = dynamic.counts
    } else {
      failureReason =
        'Supabase credentials (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) missing'
    }
  } catch (error) {
    failureReason = error?.message
      ? `Supabase dynamic content unavailable: ${error.message}`
      : 'Supabase dynamic content unavailable'
  }

  const existingContent = readExistingSitemap()
  const decision = decideSitemapWrite({
    dynamicAvailable,
    generatedCount: routes.length,
    existingContent,
  })

  if (!decision.write) {
    console.warn(
      `[sitemap] ${failureReason}; preserving the last known-good sitemap ` +
        `at ${OUT} (${countSitemapUrls(existingContent)} URL(s)).`,
    )
    return
  }

  if (decision.bootstrap) {
    console.warn(
      `[sitemap] ${failureReason} and no usable existing sitemap; ` +
        'writing a static-only bootstrap sitemap.',
    )
  }

  const dynamicSummary =
    counts === null
      ? 'static routes only'
      : `${counts.articles} article(s), ${counts.categories} categorie(s), ` +
        `${counts.tags} tag(s), ${counts.authors} author(s)`

  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, buildXml(origin, routes), 'utf8')
  console.log(
    `[sitemap] wrote ${OUT} (origin: ${origin}, dynamic: ${dynamicSummary})`,
  )
}

// Run the generator only when executed directly; the module stays importable
// so the pure helpers (articlePath, buildXml) can be smoke-tested.
const isDirectRun =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])

if (isDirectRun) {
  main()
}

export { articlePath, buildXml, STATIC_ROUTES }