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
// intentionally NOT consulted. Even when this step runs on a developer machine
// that has `.env.local` present, the sitemap always resolves to the production
// domain.
//
// Usage:
//   npm run sitemap
//
// Dynamic routes (published articles, active categories/authors/tags) require a
// deployment-time data source (e.g. a Supabase query). Until that exists,
// this script covers the static pages only.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'sitemap.xml')

// The final production origin. Sitemaps are always generated against this
// domain unless an explicit production VITE_SITE_URL is provided (env var or
// .env.production file). Never read from `.env.local`, which is the local dev
// origin (localhost) and belongs only to development.
const PRODUCTION_ORIGIN = 'https://techvisiondz.com'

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