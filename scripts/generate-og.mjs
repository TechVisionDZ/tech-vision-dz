#!/usr/bin/env node
// Build-time prerenderer for article Open Graph / Twitter metadata.
//
// The front-end is a static Vite SPA with no server, so the prerendered HTML is
// served from the Workers assets directory index at the trailing-slash form
// `/article/<slug>/` (and the per-language `/ar|en|fr/article/<slug>/` URLs);
// the no-slash form `/article/<slug>` is the legacy alias that Cloudflare
// redirects to the slash form. Social crawlers (Facebook, WhatsApp, X/Twitter,
// LinkedIn, Telegram, Discord) read the served HTML before (or without)
// executing JavaScript, so article-specific og:/twitter: tags must exist in the
// served HTML statically.
//
// This script runs AFTER `vite build` (npm `postbuild`), reads the freshly
// built dist/index.html, and emits `dist/<article|lang>/<slug>/index.html` for
// every *completed* translation of every published article: the same SPA shell
// with article-specific metadata injected into <head> and the correct
// lang/dir on <html>. The injected tags carry the `data-seo` marker so the
// runtime SEO manager (src/lib/usePageMeta.ts) rebuilds them on navigation
// exactly like the baseline tags. Static files in the Workers assets directory
// naturally take precedence over the SPA fallback, so no wrangler/Cloudflare
// change is needed.
//
// Long slugs (>= MAX_SLUG_DIR_BYTES, the ext4/NTFS filesystem limit for a
// single directory component) cannot exist verbatim as `dist/article/<slug>/`,
// but they ARE emitted in the sitemap (scripts/generate-sitemap.mjs has no byte
// cap). To keep sitemap and prerender in sync without changing the public URL,
// each long-slug page is written to a collision-safe hashed directory under
// dist/_og/<hash>/ and a `dist/_redirects` rule rewrites (HTTP 200 proxy) the
// exact public URL `/article/<slug>/` to it. `_redirects` is parsed by Workers
// Static Assets and only affects the listed paths, so the SPA fallback and all
// other routes are untouched. The rewritten page keeps the real article
// slug in its own canonical/og:url tags (the dedup signal Cloudflare documents
// for proxied pages), so crawlers keep indexing the original long URL.
//
// Video articles get og:video metadata (see resolveVideoMeta): either a
// <video_url> embed (YouTube -> og:video type text/html, and if the article
// has no cover the deterministic `https://img.youtube.com/vi/<id>/maxresdefault.jpg`
// thumbnail is used as og:image) or an uploaded role="video" media row
// (Supabase public URL, og:video type from its mime_type).
//
// Canonical + og:url always point at the source (Algerian Darija) URL for every
// language, mirroring the runtime SPA's SEO rule; per-language hreflang
// alternates (including x-default -> source) are embedded in each page's head.
// Every emitted article URL uses the trailing-slash form so it matches the
// prerendered page served directly by Workers assets (no redirect before the
// canonical target).
//
// Supabase access mirrors scripts/generate-sitemap.mjs: public, publishable
// (anon) key only — never the service-role secret. The data phase is fail-open:
// if credentials are missing or a query fails, the script logs a warning and
// exits successfully without writing anything, so the normal application build
// is preserved.
//
// Origin precedence (high to low):
//   1. process.env.VITE_SITE_URL                 — explicit deploy/CI env var
//   2. .env.production.local / .env.production   — explicit production env file
//   3. https://techvisiondz.com                  — hardcoded production default
//
// Usage:
//   npm run build   (runs this automatically via the postbuild hook)
//   node scripts/generate-og.mjs

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const INDEX_FILE = join(DIST, 'index.html')

const PRODUCTION_ORIGIN = 'https://techvisiondz.com'

// Languages. Source content is Algerian Darija ('arq'); 'ar' Modern Standard
// Arabic, 'en' English, 'fr' French. Only completed translations are emitted.
const SOURCE_LANGUAGE = 'arq'
const SEO_LANGUAGE = { arq: 'ar-DZ', ar: 'ar', en: 'en', fr: 'fr' }
const OG_LOCALE = { arq: 'ar_DZ', ar: 'ar', en: 'en_US', fr: 'fr_FR' }
const HTML_DIR = { arq: 'rtl', ar: 'rtl', en: 'ltr', fr: 'ltr' }
const SITE_NAME = 'TECH VISION DZ'
const FALLBACK_IMAGE_ORIGIN_PATH = '/favicon.png'
const FALLBACK_IMAGE_WIDTH = 512
const FALLBACK_IMAGE_HEIGHT = 512
const FALLBACK_IMAGE_TYPE = 'image/png'

const SITE_DESCRIPTION =
  'منصة إخبارية تقنية جزائرية تغطي آخر أخبار التكنولوجيا والذكاء الاصطناعي والشركات الناشئة.'

// og:description / meta description limits. Open Graph descriptions are
// typically truncated around 200 characters; staying shorter avoids awkward
// mid-word cuts across platforms.
const OG_DESCRIPTION_MAX_LENGTH = 160

const HTML_TAG_RE = /<[^>]*>/g
const WHITESPACE_RE = /\s+/g

// Slugs are used verbatim as a URL path segment and (when short enough) as a
// filesystem directory name (note: Windows rejects \ / : * ? " < > | in
// names). Allow Unicode letters/digits (Arabic slugs), spaces, hyphens and
// underscores only; reject path traversal, control characters and anything
// URL-hostile.
const VALID_SLUG_PATTERN = /^[\p{L}\p{N}\s_-]+$/u

// A CJK/emoji character can be 3-4 UTF-8 bytes, Arabic is 2; ext4/APFS cap a
// path component at 255 UTF-8 bytes and NTFS at 255 UTF-16 code units. Byte
// length is always >= code-unit length, so a 250-byte cap keeps a slug legal
// as a single directory component everywhere (Linux is what Cloudflare serves
// from). Longer URL-safe slugs are NOT skipped: they get a hashed storage
// directory plus a Cloudflare _redirects rewrite so the public URL still maps
// to a prerendered page (see articleStorageDir / buildRedirectLine).
const MAX_SLUG_DIR_BYTES = 250

// A slug that is safe to use as a URL path segment and, when within
// MAX_SLUG_DIR_BYTES, as a directory name. No byte-cap here: long slugs are
// redirected, not rejected.
function isUrlSafeSlug(slug) {
  if (typeof slug !== 'string' || !slug) return false
  if (slug.trim() !== slug) return false
  if (slug === '.' || slug === '..') return false
  return VALID_SLUG_PATTERN.test(slug)
}

// Backwards-compatible helper: was the old `isValidSlug`. A slug passes only
// when it is URL-safe AND short enough to be written verbatim as a
// directory. Non-directory-safe slugs are still valid URLs — they are mapped
// via the _redirects table instead of being skipped.
function canUseSlugAsDir(slug) {
  return isUrlSafeSlug(slug) && Buffer.byteLength(slug, 'utf8') <= MAX_SLUG_DIR_BYTES
}

function isValidSlug(slug) {
  return canUseSlugAsDir(slug)
}

// Reads a single KEY from a given env file. Used only for the public
// (publishable) Supabase credentials and the production origin, mirroring how
// the sitemap generator reads them.
function readEnvFile(fileName, key) {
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
  const file =
    readEnvFile('.env.production.local', 'VITE_SITE_URL') ||
    readEnvFile('.env.production', 'VITE_SITE_URL')
  if (file) return file.replace(/\/+$/, '')
  return PRODUCTION_ORIGIN
}

function resolveSupabaseConfig() {
  const url =
    process.env.VITE_SUPABASE_URL ||
    readEnvFile('.env.local', 'VITE_SUPABASE_URL') ||
    readEnvFile('.env', 'VITE_SUPABASE_URL')
  const key =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    readEnvFile('.env.local', 'VITE_SUPABASE_PUBLISHABLE_KEY') ||
    readEnvFile('.env', 'VITE_SUPABASE_PUBLISHABLE_KEY')
  if (!url || !key) return null
  return { url, key }
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function toIso(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

function positiveInt(value) {
  const n = Number.parseInt(String(value), 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value)
}

// Strips HTML tags and collapses whitespace (newlines, tabs, runs of spaces)
// into a single line of plain text usable in a meta description. Returns null
// when there is nothing meaningful to keep.
function extractPlainText(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const text = value
    .replace(HTML_TAG_RE, ' ')
    .replace(WHITESPACE_RE, ' ')
    .trim()
  return text || null
}

function truncateDescription(text, maxLength) {
  if (text.length <= maxLength) return text
  const cut = text.slice(0, maxLength - 1).replace(/[\s,;:.,،؛—–-]+$/, '')
  return `${cut.trim()}…`
}

// Normalizes a single description source: plain text only, no HTML, collapsed
// whitespace, capped length. Returns null for empty/meaningless input.
function cleanDescription(value) {
  const text = extractPlainText(value)
  return text ? truncateDescription(text, OG_DESCRIPTION_MAX_LENGTH) : null
}

// Newest-first preference for the og:description / meta description:
//   1. explicit SEO/meta description
//   2. article excerpt
//   3. first meaningful text extracted from the article body
//   4. site-wide description as the final fallback
function pickDescription(translation) {
  return (
    cleanDescription(translation?.meta_description) ||
    cleanDescription(translation?.excerpt) ||
    cleanDescription(translation?.body) ||
    SITE_DESCRIPTION
  )
}

// Fetches published articles and all their translation rows (each with its
// completion status) plus cover media metadata, using only the publishable
// (anon) key, mirroring the app's public queries and RLS. Any failure here is
// raised to the caller for the fail-open fallback.
async function loadPublishedArticles(config) {
  const supabase = createClient(config.url, config.key)

  const { data, error } = await supabase
    .from('articles')
    .select(
      `id,
       published_at,
       updated_at,
       video_url,
       article_translations (
         language_code,
         title,
         slug,
         excerpt,
         body,
         seo_title,
         meta_description,
         status
       ),
       article_media (
         role,
         media (
           id,
           type,
           mime_type,
           width,
           height,
           storage_path,
           bucket
         )
       )`,
    )
    .eq('status', 'published')

  if (error) {
    throw new Error(`articles query failed: ${error.message ?? 'unknown error'}`)
  }

  return { supabase, rows: data ?? [] }
}

function pickTranslation(row, code) {
  const translations = Array.isArray(row?.article_translations)
    ? row.article_translations
    : []
  if (translations.length === 0) return null
  return (
    translations.find(
      (t) => t && t.language_code === code && t.status === 'completed',
    ) ??
    translations.find(
      (t) => t && t.language_code === code,
    ) ??
    null
  )
}

// The completed source + target translations for a row, as { code, slug }.
function completedLanguages(row) {
  const translations = Array.isArray(row?.article_translations)
    ? row.article_translations
    : []
  return translations
    .filter((t) => t?.language_code && t.status === 'completed' && t.slug)
    .map((t) => ({ code: t.language_code, slug: t.slug }))
}

function coverMedia(row) {
  const links = Array.isArray(row?.article_media) ? row.article_media : []
  const link = links.find((item) => item?.role === 'cover')
  return link?.media ?? null
}

function videoMedia(row) {
  const links = Array.isArray(row?.article_media) ? row.article_media : []
  const link = links.find((item) => item?.role === 'video')
  return link?.media ?? null
}

// The article's embedded video URL (articles.video_url). Only https is a
// usable og:video; anything else is ignored, never fabricated.
function articleEmbedUrl(row) {
  const url = typeof row?.video_url === 'string' ? row.video_url.trim() : ''
  return isHttpUrl(url) ? url : null
}

// Deterministic YouTube ID extraction, mirroring src/lib/embeds/parse.ts
// (youtubeVideoId) so the build-time prerender resolves the same IDs the
// runtime player does. Returns null for anything that is not a strict,
// https YouTube URL.
function youtubeVideoId(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  let url
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  const host = url.hostname
  if (host !== 'youtube.com' && host !== 'www.youtube.com' && host !== 'm.youtube.com' && host !== 'youtu.be') {
    return null
  }
  if (host === 'youtu.be') {
    const match = /^\/([A-Za-z0-9_-]{6,20})\/?$/.exec(url.pathname)
    return match ? match[1] : null
  }
  const path = url.pathname
  if (path === '/watch' || path === '/watch/') {
    const v = url.searchParams.get('v')
    return v && /^[A-Za-z0-9_-]{6,20}$/.test(v) ? v : null
  }
  const match = /^\/(shorts|embed|live)\/([A-Za-z0-9_-]{6,20})\/?$/.exec(path)
  return match ? match[2] : null
}

// Deterministic YouTube thumbnail for an embed ID (no scraping, no request).
// maxresdefault.jpg is only used as an og:image fallback when the article has
// no cover media, so a missing maxres frame never replaces a real cover.
function youtubeThumbnail(id) {
  return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`
}

// Resolves the og:video metadata for an article:
//   1. articles.video_url (embed)  -> og:video = the embed URL, type text/html
//      (YouTube embed URLs first, mirroring runtime rendering). No width/height.
//   2. article_media role="video"  -> Supabase public storage URL, type from the
//      stored mime_type (video/*).
// Returns null (no tags emitted) otherwise.
function resolveVideoMeta(row, webOrigin, supabase) {
  const embedUrl = articleEmbedUrl(row)
  if (embedUrl) {
    const id = youtubeVideoId(embedUrl)
    const url = id ? `https://www.youtube.com/embed/${id}` : embedUrl
    return {
      url,
      type: 'text/html',
      thumbnail: id ? youtubeThumbnail(id) : null,
    }
  }
  const media = videoMedia(row)
  if (media?.bucket && media?.storage_path) {
    const publicUrl = supabase.storage
      .from(media.bucket)
      .getPublicUrl(media.storage_path).data?.publicUrl
    if (isHttpUrl(publicUrl)) {
      const type = /^video\//i.test(media?.mime_type ?? '')
        ? media.mime_type
        : 'video/mp4'
      return { url: publicUrl, type, thumbnail: null }
    }
  }
  return null
}

// Percent-encodes a single URL path segment (the slug). `_redirects` matches
// against the raw incoming URL path, where Unicode and spaces arrive
// percent-encoded exactly as the browser sent them, so the source rules are
// written percent-encoded to match byte-for-byte. Slugs only contain letters,
// digits, whitespace, `-` and `_` (per VALID_SLUG_PATTERN), so
// encodeURIComponent is lossless for them.
function encodeSlugSegment(value) {
  return encodeURIComponent(value)
}

// Where an article's prerendered page is written relative to DIST, always with
// a trailing slash. Directory-safe slugs keep the public path verbatim;
// long (>= MAX_SLUG_DIR_BYTES) slugs go into a collision-safe hashed namespace
// dist/_og/<sha256>/ so multiple languages and repeated builds never clash,
// and the public URL is preserved via a _redirects rewrite.
function articleStorageDir(languageCode, slug) {
  if (canUseSlugAsDir(slug)) {
    return articlePath(languageCode, slug)
  }
  const hash = createHash('sha256')
    .update(`article:${languageCode}:${slug}`)
    .digest('hex')
  return `/_og/${hash}/`
}

// A `_redirects` line (source destination code) that rewrites the EXACT public
// URL of a long-slug article to its hashed page. Returns null for
// directory-safe slugs (served directly, nothing to rewrite). The public URL
// byte-for-byte is the source; only the on-disk location is remapped.
function buildRedirectLine(languageCode, slug) {
  if (canUseSlugAsDir(slug)) return null
  const encoded = articlePath(languageCode, slug)
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeSlugSegment(segment))
    .join('/')
  return {
    from: `/${encoded}/`,
    to: articleStorageDir(languageCode, slug),
    code: 200,
    slug,
    languageCode,
  }
}

function buildRedirectsFile(redirects) {
  const lines = redirects.map((r) => `${r.from} ${r.to} ${r.code}`)
  return lines.length
    ? `# Auto-generated by scripts/generate-og.mjs — long-slug article\n` +
      `# rewrites keeping the exact public URL while the prerendered page\n` +
      `# lives in a hashed directory. Parsed by Workers Static Assets.\n` +
      lines.join('\n') +
      '\n'
    : ''
}

function buildMetadata(row, languageCode, webOrigin, supabase) {
  const translation = pickTranslation(row, languageCode)
  if (!translation) {
    return { ok: false }
  }
  if (!SEO_LANGUAGE[languageCode]) {
    return { ok: false, reason: `unsupported language ${languageCode}` }
  }

  const languages = completedLanguages(row)
  const source = languages.find((t) => t.code === SOURCE_LANGUAGE)
  if (!source?.slug) {
    return { ok: false, reason: 'source translation is missing or not completed' }
  }

  const slug = translation.slug
  // URL-safety only: very long slugs are still emitted (via a _redirects
  // rewrite, see main), so isUrlSafeSlug is used instead of isValidSlug.
  if (!isUrlSafeSlug(slug)) {
    return { ok: false, reason: `invalid slug ${JSON.stringify(slug)}` }
  }

  const media = coverMedia(row)
  const cover = {
    articleId: row.id ?? null,
    slug,
    hasCoverMedia: media !== null,
    mediaId: media?.id ?? null,
    bucket: media?.bucket ?? null,
    storagePath: media?.storage_path ?? null,
    fallbackReason: null,
    fallbackKind: null,
  }

  const video = resolveVideoMeta(row, webOrigin, supabase)

  let image = null
  if (media?.bucket && media?.storage_path) {
    const publicUrl = supabase.storage
      .from(media.bucket)
      .getPublicUrl(media.storage_path).data?.publicUrl
    if (isHttpUrl(publicUrl)) image = publicUrl
  }

  let imageType = null
  let imageWidth = null
  let imageHeight = null
  if (image && media && media.mime_type && /^image\//i.test(media.mime_type)) {
    imageType = media.mime_type
    imageWidth = positiveInt(media.width)
    imageHeight = positiveInt(media.height)
  }

  // Image priority: cover -> embedded video thumbnail -> site logo. The video
  // thumbnail is used only when there is genuinely no usable cover, so a
  // fallback frame never masks a broken cover relationship.
  if (!image && video?.thumbnail) {
    image = video.thumbnail
    imageType = 'image/jpeg'
    imageWidth = 1280
    imageHeight = 720
    cover.fallbackReason = cover.hasCoverMedia
      ? 'cover media present but could not be resolved; using video thumbnail'
      : 'article has no cover media (role="cover"); using video thumbnail'
    cover.fallbackKind = 'video-thumbnail'
  }

  if (!image) {
    // Genuine last resort only: no usable cover image and no video thumbnail.
    // When an article has a cover media link that failed to resolve, that is
    // reported (fallbackReason is surfaced as a warning in main) instead of
    // silently hiding a broken media relationship. The site logo is used only
    // when there is truly nothing else, and always as an absolute URL, never a
    // data: URI.
    cover.fallbackKind = 'logo'
    cover.fallbackReason = cover.hasCoverMedia
      ? 'cover media present but could not be resolved to a usable public URL'
      : 'article has no cover media (role="cover") and no embed video thumbnail'
    image = `${webOrigin}${FALLBACK_IMAGE_ORIGIN_PATH}`
    imageType = FALLBACK_IMAGE_TYPE
    imageWidth = FALLBACK_IMAGE_WIDTH
    imageHeight = FALLBACK_IMAGE_HEIGHT
  }

  const title = translation.seo_title || translation.title || SITE_NAME
  const description = pickDescription(translation)
  // Canonical and og:url always resolve to the source (Darija) URL — this is
  // the SEO rule the runtime SPA applies for every language (and where hreflang
  // x-default points), so the static shell must match it exactly. Article URLs
  // use the trailing-slash form that Workers assets serves directly.
  const canonical = `${webOrigin}/article/${source.slug}/`
  const alternates = languages
    .filter((t) => SEO_LANGUAGE[t.code])
    .map((t) => ({
      hreflang: SEO_LANGUAGE[t.code],
      href: `${webOrigin}${articlePath(t.code, t.slug)}`,
    }))
  const xDefault = `${webOrigin}/article/${source.slug}/`

  return {
    ok: true,
    slug,
    languageCode,
    storageDir: articleStorageDir(languageCode, slug),
    redirect: buildRedirectLine(languageCode, slug),
    ogLocale: OG_LOCALE[languageCode],
    htmlLang: SEO_LANGUAGE[languageCode],
    htmlDir: HTML_DIR[languageCode],
    canonical,
    pageUrl: `${webOrigin}${articlePath(languageCode, slug)}`,
    alternates,
    xDefault,
    pageTitle: `${title} | ${SITE_NAME}`,
    ogTitle: title,
    description,
    cover,
    video,
    image,
    imageType,
    imageWidth,
    imageHeight,
    publishedAt: toIso(row.published_at),
    modifiedAt: toIso(row.updated_at),
  }
}

function articlePath(code, slug) {
  return code === SOURCE_LANGUAGE
    ? `/article/${slug}/`
    : `/${code}/article/${slug}/`
}

function buildSeoBlock(meta) {
  const lines = []
  const push = (tag) => lines.push(`    ${tag}`)

  push(`<link rel="canonical" data-seo="1" href="${escapeAttr(meta.canonical)}" />`)
  if (Array.isArray(meta.alternates)) {
    for (const alt of meta.alternates) {
      push(
        `<link rel="alternate" data-seo="1" hreflang="${escapeAttr(alt.hreflang)}" href="${escapeAttr(alt.href)}" />`,
      )
    }
    push(
      `<link rel="alternate" data-seo="1" hreflang="x-default" href="${escapeAttr(meta.xDefault)}" />`,
    )
  }
  push(`<meta data-seo="1" name="description" content="${escapeAttr(meta.description)}" />`)
  push(`<meta data-seo="1" property="og:type" content="article" />`)
  push(`<meta data-seo="1" property="og:site_name" content="${SITE_NAME}" />`)
  push(`<meta data-seo="1" property="og:locale" content="${escapeAttr(meta.ogLocale)}" />`)
  push(`<meta data-seo="1" property="og:title" content="${escapeAttr(meta.ogTitle)}" />`)
  push(
    `<meta data-seo="1" property="og:description" content="${escapeAttr(meta.description)}" />`,
  )
  push(`<meta data-seo="1" property="og:url" content="${escapeAttr(meta.canonical)}" />`)
  push(`<meta data-seo="1" property="og:image" content="${escapeAttr(meta.image)}" />`)
  if (meta.imageWidth) {
    push(`<meta data-seo="1" property="og:image:width" content="${meta.imageWidth}" />`)
  }
  if (meta.imageHeight) {
    push(`<meta data-seo="1" property="og:image:height" content="${meta.imageHeight}" />`)
  }
  if (meta.imageType) {
    push(`<meta data-seo="1" property="og:image:type" content="${escapeAttr(meta.imageType)}" />`)
  }
  if (meta.video) {
    push(`<meta data-seo="1" property="og:video" content="${escapeAttr(meta.video.url)}" />`)
    push(`<meta data-seo="1" property="og:video:url" content="${escapeAttr(meta.video.url)}" />`)
    push(`<meta data-seo="1" property="og:video:secure_url" content="${escapeAttr(meta.video.url)}" />`)
    push(`<meta data-seo="1" property="og:video:type" content="${escapeAttr(meta.video.type)}" />`)
  }
  if (meta.publishedAt) {
    push(`<meta data-seo="1" property="article:published_time" content="${meta.publishedAt}" />`)
  }
  if (meta.modifiedAt) {
    push(`<meta data-seo="1" property="article:modified_time" content="${meta.modifiedAt}" />`)
  }
  push(`<meta data-seo="1" name="twitter:card" content="summary_large_image" />`)
  push(`<meta data-seo="1" name="twitter:title" content="${escapeAttr(meta.ogTitle)}" />`)
  push(
    `<meta data-seo="1" name="twitter:description" content="${escapeAttr(meta.description)}" />`,
  )
  push(`<meta data-seo="1" name="twitter:image" content="${escapeAttr(meta.image)}" />`)

  return lines.join('\n')
}

// Baseline head markers. Vite publishes the app script/modulepreload/stylesheet
// inside <head> AFTER the data-seo block, so we must remove only the managed
// meta block (comment + data-seo tags) and leave the asset tags untouched.
const SEO_COMMENT_RE =
  /<!--\s*The meta\/link tags below carry the `data-seo` marker[\s\S]*?-->\s*/i
const DATA_SEO_META_RE = /<\s*meta\b[^>]*\bdata-seo="1"[^>]*>\s*/gi

// Returns the whole article HTML: the SPA shell with the managed SEO block
// replaced by article-specific metadata. Only the title and data-seo meta/link
// tags change; favicon links, viewport, fonts, AdSense script, CSP and the Vite
// app scripts/CSS remain exactly as in dist/index.html.
function renderArticleHtml(baseline, meta) {
  const block =
    `    <!--\n` +
    `      Article Open Graph / Twitter metadata prerendered at build time\n` +
    `      (scripts/generate-og.mjs). Carries the data-seo marker so the\n` +
    `      runtime SEO manager (src/lib/usePageMeta.ts) reconciles it on load.\n` +
    `    -->\n` +
    buildSeoBlock(meta)

  // 1. Drop the baseline explanatory comment and every data-seo meta tag.
  const stripped = baseline.replace(SEO_COMMENT_RE, '').replace(DATA_SEO_META_RE, '')
  if (stripped === baseline) {
    throw new Error(
      'generate-og: could not locate the managed data-seo block in dist/index.html; ' +
        'the head layout may have changed — update scripts/generate-og.mjs.',
    )
  }

  // 2. Swap the title and insert the article metadata block after it.
  const withTitle = stripped.replace(
    /<title>[^<]*<\/title>/,
    `<title>${escapeAttr(meta.pageTitle)}</title>\n${block}`,
  )
  if (withTitle === stripped) {
    throw new Error(
      'generate-og: could not locate the <title> element in dist/index.html.',
    )
  }

  // 3. Set the document-level language/direction for this locale.
  const htmlTag = /<html[^>]*>/

  if (!htmlTag.test(withTitle)) {
    throw new Error(
      'generate-og: could not locate the <html> element in dist/index.html.',
    )
  }

  const withLanguage = withTitle.replace(
    htmlTag,
    `<html lang="${escapeAttr(meta.htmlLang)}" dir="${escapeAttr(meta.htmlDir)}">`,
  )

  // 4. Guard: the SPA asset tags must survive the surgery, otherwise the
  // prerendered page would render unstyled and never hydrate.
  if (
    !withLanguage.includes('<div id="root">') ||
    !/<script\b[^>]*\btype="module"/.test(withLanguage) ||
    !/rel="modulepreload"/.test(withLanguage) ||
    !/rel="stylesheet"/.test(withLanguage)
  ) {
    throw new Error(
      'generate-og: Vite asset tags (module script / modulepreload / stylesheet) ' +
        'went missing during head surgery in dist/index.html — update scripts/generate-og.mjs.',
    )
  }

  return withLanguage
}

async function main() {
  let baseline
  try {
    baseline = readFileSync(INDEX_FILE, 'utf8')
  } catch {
    throw new Error(
      `generate-og: ${INDEX_FILE} not found. Run \`npm run build\` first (this ` +
        `script reads the freshly built SPA shell).`,
    )
  }

  const webOrigin = resolveOrigin()
  const config = resolveSupabaseConfig()

  let rows = []
  let supabase = null
  if (!config) {
    console.warn(
      '[og] Supabase credentials (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) ' +
        'missing; skipping article metadata prerendering.',
    )
  } else {
    try {
      const loaded = await loadPublishedArticles(config)
      rows = loaded.rows
      supabase = loaded.supabase
    } catch (error) {
      console.warn(
        '[og] Supabase dynamic content unavailable; skipping article metadata prerendering.',
      )
      if (error?.message) console.warn(`[og] ${error.message}`)
    }
  }

  const written = []
  const skipped = []
  const seen = new Set()
  const redirects = new Map()
  for (const row of rows) {
    const languages = completedLanguages(row)
    if (languages.length === 0) {
      skipped.push('no completed translations')
      continue
    }
    for (const { code } of languages) {
      const meta = buildMetadata(row, code, webOrigin, supabase)
      if (!meta.ok) {
        if (meta.reason) skipped.push(meta.reason)
        continue
      }
      if (seen.has(`${code}/${meta.slug}`.toLowerCase())) {
        skipped.push(`duplicate slug ${code}/${meta.slug}`)
        continue
      }
      seen.add(`${code}/${meta.slug}`.toLowerCase())

      if (meta.cover?.fallbackReason) {
        const c = meta.cover
        console.warn(
          `[og] WARNING: using the site ${c.fallbackKind === 'video-thumbnail' ? 'video thumbnail' : 'logo'} as og:image for "${c.slug}" ` +
            `(language ${code}; article id ${c.articleId}; cover media id ${c.mediaId}; ` +
            `bucket=${c.bucket ?? ''}; storage_path=${c.storagePath ?? ''}) — ` +
            c.fallbackReason,
        )
      }

      if (!/^https:\/\/[^\s]+$/.test(meta.image)) {
        throw new Error(
          `generate-og: og:image must be an absolute HTTPS URL (slug ${meta.slug})`,
        )
      }

      const outFile = join(DIST, ...meta.storageDir.split('/'), 'index.html')
      mkdirSync(dirname(outFile), { recursive: true })
      writeFileSync(outFile, renderArticleHtml(baseline, meta), 'utf8')
      if (meta.redirect) {
        // source is unique per language/slug; a Map keyed on the source keeps
        // the file small and deterministic even if rows repeat.
        redirects.set(meta.redirect.from, meta.redirect)
      }
      written.push(meta.slug)
    }
  }

  const redirectsFileText = buildRedirectsFile([...redirects.values()])
  if (redirectsFileText) {
    writeFileSync(join(DIST, '_redirects'), redirectsFileText, 'utf8')
  }

  for (const reason of skipped) console.warn(`[og] skipped: ${reason}`)
  console.log(
    `[og] wrote ${written.length} article metadata page(s) (origin: ${webOrigin}, ` +
      `redirects: ${redirects.size})`,
  )
}

// Run the prerender only when executed directly; the module stays importable
// so the pure helpers can be smoke-tested.
const isDirectRun =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])

if (isDirectRun) {
  main().catch((error) => {
    console.error(
      '[og] Fatal:',
      error instanceof Error ? error.message : String(error),
    )
    process.exit(1)
  })
}

export {
  buildMetadata,
  buildSeoBlock,
  renderArticleHtml,
  articlePath,
  articleStorageDir,
  buildRedirectLine,
  buildRedirectsFile,
  resolveVideoMeta,
  youtubeVideoId,
  encodeSlugSegment,
  escapeAttr,
  isUrlSafeSlug,
  canUseSlugAsDir,
  isValidSlug,
  SITE_NAME,
  PRODUCTION_ORIGIN,
}