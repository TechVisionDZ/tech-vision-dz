#!/usr/bin/env node
// Build-time generator for public/sitemap.xml.
//
// The front-end is a static Vite SPA with no server, so a true runtime sitemap
// is not possible from the client. This script is the smallest maintainable
// alternative: it emits an XML sitemap for the public, indexable routes using
// the configured site origin (VITE_SITE_URL) — the same single source of truth
// used by the SEO metadata.
//
// Usage:
//   npm run sitemap
//
// VITE_SITE_URL is read from the environment, falling back to `.env.local` /
// `.env` (parsed with a tiny regex — no dependency). If no origin is provided
// the script warns and exits without writing the file so a CI/dev build is not
// broken by missing configuration.
//
// Dynamic routes (published articles, active categories/authors/tags) require a
// deployment-time data source (e.g. a Supabase query) and a finalized production
// hostname. Until that hostname is known and a data-fed generation step exists,
// this script covers the static pages only. See the project report for the
// documented deployment requirement.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'sitemap.xml')

function readEnvFile(fileName) {
  const path = join(ROOT, fileName)
  if (!existsSync(path)) return null
  const content = readFileSync(path, 'utf8')
  const match = content.match(/^VITE_SITE_URL\s*=\s*(.+)$/m)
  if (!match) return null
  return match[1].trim().replace(/^["']|["']$/g, '')
}

function resolveOrigin() {
  const env = process.env.VITE_SITE_URL
  if (env && env.trim()) return env.trim().replace(/\/+$/, '')
  const local = readEnvFile('.env.local') || readEnvFile('.env')
  if (local) return local.replace(/\/+$/, '')
  return null
}

// Public, indexable routes. These intentionally exclude admin, auth, account,
// recovery, 404, and any query-string/session URLs.
const STATIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/news', changefreq: 'daily', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.5' },
  { path: '/contact', changefreq: 'monthly', priority: '0.5' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
]

function buildXml(origin, routes) {
  const entries = routes
    .map(
      (route) => `  <url>
    <loc>${origin}${route.path}</loc>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`
}

function main() {
  const origin = resolveOrigin()
  if (!origin) {
    console.warn(
      '[sitemap] VITE_SITE_URL is not configured; skipping sitemap generation.',
    )
    process.exit(0)
  }
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, buildXml(origin, STATIC_ROUTES), 'utf8')
  console.log(`[sitemap] wrote ${OUT} (origin: ${origin})`)
}

main()