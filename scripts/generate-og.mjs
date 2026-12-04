#!/usr/bin/env node
// Build-time prerenderer for article Open Graph / Twitter metadata.
//
// The front-end is a static Vite SPA with no server, so the prerendered HTML is
// served from the Workers assets directory index at the trailing-slash form
// `/article/<slug>/` (and the per-language `/ar|en|fr|ru/article/<slug>/` URLs);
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
// Canonical + og:url point at the exact rendered language URL. Per-language
// hreflang alternates (including x-default -> source) are embedded in each
// page's head; reciprocal links come from the same completed-language set.
// Every emitted article URL uses the trailing-slash form so it matches the
// prerendered page served directly by Workers assets (no redirect before the
// canonical target).
//
// Static <h1> for no-JS crawlers. The SPA shell ships an empty
// `<div id="root"></div>`, so a crawler that does not execute JavaScript sees
// no <h1> anywhere on the site — on the homepage and on every article alike.
// Each generated page therefore gets exactly ONE static <h1> inside #root: the
// article's own translation title on article pages (the exact text ArticleView
// renders, so the served heading and the live heading agree) and the site name
// on the homepage (the same value the app falls back to and already published
// as og:site_name). The element reuses the class the React tree applies to the
// same heading, so the fallback inherits the app's own styling and the visual
// design is unchanged. createRoot() clears #root on mount, so the live DOM
// never ends up with two <h1> elements and the app's own heading is the only
// one a browser ever sees.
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
// Arabic, 'en' English, 'fr' French and 'ru' Russian. Only completed
// translations are emitted.
const SOURCE_LANGUAGE = 'arq'
const SEO_LANGUAGE = { arq: 'ar-DZ', ar: 'ar', en: 'en', fr: 'fr', ru: 'ru' }
const OG_LOCALE = { arq: 'ar_DZ', ar: 'ar', en: 'en_US', fr: 'fr_FR', ru: 'ru_RU' }
const HTML_DIR = { arq: 'rtl', ar: 'rtl', en: 'ltr', fr: 'ltr', ru: 'ltr' }
const SITE_NAME = 'TECH VISION DZ'
const FALLBACK_IMAGE_ORIGIN_PATH = '/favicon.png'
const FALLBACK_IMAGE_WIDTH = 512
const FALLBACK_IMAGE_HEIGHT = 512
const FALLBACK_IMAGE_TYPE = 'image/png'

// Site-wide description used only as the final fallback in pickDescription when
// an article has no meta description, excerpt, or readable body text. Bilingual
// (Arabic + English) on purpose; this is a description of the site itself, not a
// statement about which languages the site publishes content in.
const SITE_DESCRIPTION =
  'منصة متخصصة في عالم التكنولوجيا والذكاء الاصطناعي، تقدم محتوى حول أحدث الأجهزة، البرمجيات، الابتكارات والتسريبات. | A technology-focused platform covering the latest in technology, artificial intelligence, devices, software, innovations, leaks, and upcoming technologies.'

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

// Media roles the OG renderer actually reads:
//   cover -> og:image plus the og:image:type/width/height triple
//   video -> og:video metadata and the deterministic YouTube-thumbnail
//            fallback used when an article has no usable cover
// `role` is a plain column on article_media, so this is an ordinary filter with
// no join hint and no inner-join semantics. RLS
// (article_media_select_public, migration 0021) already restricts the result to
// rows whose article is published, so no draft media is returned and no
// article_id list has to be sent. The gallery / inline / download / attachment
// rows are never read by this script, so they no longer cross the wire.
const OG_MEDIA_ROLES = ['cover', 'video']

// Minimal article projection for the prerender. Every column below is consumed
// by buildMetadata / pickDescription / pickTranslation / completedLanguages:
//   id             -> cover.articleId, reported in the fallback warning
//   published_at   -> article:published_time
//   updated_at     -> article:modified_time
//   video_url      -> og:video embed URL (articleEmbedUrl)
//   language_code  -> translation matching + hreflang alternates
//   status         -> only 'completed' translations are emitted
//   slug           -> output directory, canonical, og:url, alternates
//   title          -> og:title, <title> and the static <h1>
//   seo_title      -> og:title override
//   meta_description / excerpt / body -> pickDescription's preference chain
// `body` is kept on purpose: it is the third pickDescription fallback, so
// dropping it would change og:description for every article that has neither a
// meta description nor an excerpt. Nothing else was ever needed here — the
// author, category, tag, affiliate, download, software and video-column joins
// were never part of this query.
const ogArticleSelect = `id,
       published_at,
       updated_at,
       featured,
       reading_time_minutes,
       video_url,
       authors (
         id,
         slug,
         author_translations (
           language_code,
           display_name,
           slug
         )
       ),
       categories (
         id,
         slug,
         category_translations (
           language_code,
           name,
           slug
         )
       ),
       article_translations (
         language_code,
         title,
         slug,
         excerpt,
         body,
         seo_title,
         meta_description,
         status
       )`

// Cover + video media only. `id` stays because the fallback warning reports the
// cover media id; `mime_type`, `width`, `height`, `bucket` and `storage_path`
// all feed emitted tags. `type` is not read anywhere in this script and has
// been dropped.
const ogMediaSelect = `article_id,
       role,
       media (
         id,
         mime_type,
         width,
         height,
         storage_path,
         bucket
       )`

// Fetches published articles and all their translation rows (each with its
// completion status), then the cover/video media for those same published
// articles, using only the publishable (anon) key and the existing public RLS.
// Any failure here is raised to the caller for the fail-open fallback.
//
// This is exactly two fixed requests — never one per article. The media rows
// are joined back onto each article in the same `{ role, media }` shape the
// helpers below already expect, so coverMedia / videoMedia / resolveVideoMeta /
// buildMetadata and every byte of generated output are unchanged.
async function loadPublishedArticles(config) {
  const supabase = createClient(config.url, config.key)

  const { data, error } = await supabase
    .from('articles')
    .select(ogArticleSelect)
    .eq('status', 'published')

  if (error) {
    throw new Error(`articles query failed: ${error.message ?? 'unknown error'}`)
  }

  const { data: mediaRows, error: mediaError } = await supabase
    .from('article_media')
    .select(ogMediaSelect)
    .in('role', OG_MEDIA_ROLES)

  if (mediaError) {
    throw new Error(
      `article_media query failed: ${mediaError.message ?? 'unknown error'}`,
    )
  }

  const mediaByArticle = new Map()
  for (const link of mediaRows ?? []) {
    const articleId = link?.article_id
    if (!articleId) continue
    const links = mediaByArticle.get(articleId)
    if (links) {
      links.push(link)
    } else {
      mediaByArticle.set(articleId, [link])
    }
  }

  const rows = (data ?? []).map((row) => ({
    ...row,
    article_media: mediaByArticle.get(row.id) ?? [],
  }))

  return { supabase, rows }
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

function selectHomepageArticle(rows) {
  const sourceArticles = rows
    .filter((row) =>
      completedLanguages(row).some((translation) => translation.code === 'arq'),
    )
    .sort((a, b) =>
      String(b.published_at ?? '').localeCompare(String(a.published_at ?? '')),
    )
  return sourceArticles.find((row) => row.featured === true) ?? sourceArticles[0] ?? null
}

function localizedRelationTranslation(relations, key, languageCode) {
  const relation = Array.isArray(relations) ? relations[0] : relations
  if (!relation) return null
  const translations = Array.isArray(relation?.[key]) ? relation[key] : []
  return (
    translations.find((item) => item?.language_code === languageCode) ??
    null
  )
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
  // The static <h1> must match the heading the React app actually renders.
  // ArticleView.tsx renders `<h1>{article.title}</h1>`, and mappers.ts maps
  // `title` to the *translation* title — deliberately NOT `seo_title`, which is
  // only a <title>/og:title override. Using the SEO title here would make the
  // served heading differ from the live one after hydration.
  const h1 = translation.title || SITE_NAME
  const description = pickDescription(translation)
  const excerpt = translation.excerpt || ''
  const authorTranslation = localizedRelationTranslation(
    row.authors,
    'author_translations',
    languageCode,
  )
  const categoryTranslation = localizedRelationTranslation(
    row.categories,
    'category_translations',
    languageCode,
  )
  const authorName = authorTranslation?.display_name || null
  const authorSlug = authorTranslation?.slug || row.authors?.slug || null
  const categoryName = categoryTranslation?.name || null
  const categorySlug = categoryTranslation?.slug || row.categories?.slug || null
  // Canonical and og:url resolve to the exact rendered language URL. This
  // mirrors the runtime SPA and keeps translated pages self-canonical.
  // x-default remains the source Darija URL. Article URLs use the trailing-
  // slash form that Workers assets serves directly.
  const canonical = `${webOrigin}${articlePath(languageCode, slug)}`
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
    h1,
    description,
    excerpt,
    cover,
    video,
    image,
    imageType,
    imageWidth,
    imageHeight,
    publishedAt: toIso(row.published_at),
    modifiedAt: toIso(row.updated_at),
    authorName,
    authorSlug,
    categoryName,
    categorySlug,
    webOrigin,
    articleId: row.id ?? null,
    readingTimeMinutes:
      typeof row.reading_time_minutes === 'number' &&
      Number.isFinite(row.reading_time_minutes)
        ? Math.max(0, Math.floor(row.reading_time_minutes))
        : 0,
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
  const newsArticle = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: meta.h1,
    description: meta.description,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': meta.canonical,
    },
    image: meta.image,
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: meta.webOrigin,
    },
  }
  if (meta.publishedAt) newsArticle.datePublished = meta.publishedAt
  if (meta.modifiedAt) newsArticle.dateModified = meta.modifiedAt
  if (meta.authorName) {
    newsArticle.author = {
      '@type': 'Person',
      name: meta.authorName,
      ...(meta.authorSlug
        ? { url: `${meta.webOrigin}/author/${encodeURIComponent(meta.authorSlug)}` }
        : {}),
    }
  }
  push(
    `<script type="application/ld+json" data-seo="1">${JSON.stringify(newsArticle)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')}</script>`,
  )
  if (meta.categoryName && meta.categorySlug) {
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'الرئيسية',
          item: `${meta.webOrigin}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: meta.categoryName,
          item: `${meta.webOrigin}/category/${encodeURIComponent(meta.categorySlug)}`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: meta.h1,
          item: meta.canonical,
        },
      ],
    }
    push(
      `<script type="application/ld+json" data-seo="1">${JSON.stringify(breadcrumb)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')}</script>`,
    )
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

// Static, no-JS <h1> fallback.
// Crawlers that do not execute JavaScript receive the raw SPA shell, whose
// #root is empty, so they would otherwise see no <h1> on any page. Every page
// this script emits therefore carries exactly ONE static <h1> inside #root,
// reusing the same element, class and text the React tree renders for that
// page. createRoot() clears the #root children on mount, so the live DOM is
// unchanged and never ends up with two <h1> elements.
//
// The `data-seo-h1` marker makes the injection idempotent: the baseline read
// from dist/index.html may already contain a heading from a previous run, so
// the previous one is stripped before the new one is written. Without this a
// second run would stack two <h1> elements in the homepage.
const PRERENDERED_H1_RE = /<h1\b[^>]*\bdata-seo-h1="1"[^>]*>[\s\S]*?<\/h1>\s*/gi
const EMPTY_ROOT_DIV_RE = /<div id="root"><\/div>/
const PRERENDERED_HOME_HERO_RE =
  /<section\b[^>]*\bdata-homepage-prerendered="1"[^>]*>[\s\S]*?<\/section>\s*/gi
const HOME_HERO_PRELOAD_RE =
  /\r?\n[ \t]*<link\b[^>]*\bid="home-hero-image-preload"[^>]*>[ \t]*(?=\r?\n)/g
const HOME_HERO_DATA_RE =
  /\r?\n[ \t]*<script\b[^>]*\bid="home-hero-data"[^>]*>[\s\S]*?<\/script>[ \t]*(?=\r?\n)/g
const HOMEPAGE_CANONICAL_RE =
  /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>\s*/gi
const HOMEPAGE_OG_URL_RE =
  /<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*>\s*/gi

function cleanHomepagePrerender(html) {
  return html
    .replace(PRERENDERED_HOME_HERO_RE, '')
    .replace(HOME_HERO_PRELOAD_RE, '')
    .replace(HOME_HERO_DATA_RE, '')
    .replace(PRERENDERED_H1_RE, '')
}

// The class the React tree puts on the same heading, so the no-JS fallback is
// styled by the app's own CSS instead of browser defaults (no design change:
// these classes already exist and are applied by the live page).
const HOMEPAGE_H1_CLASS = 'page-title'
const ARTICLE_H1_CLASS = 'article__title'

// The prerendered page is only useful if the SPA shell survived the surgery
// intact: without the module script it never boots, without modulepreload /
// stylesheet it renders unstyled. Shared by the homepage and article paths so
// both fail the build loudly on a changed body/head layout.
function assertSpaShell(html) {
  if (
    !html.includes('<div id="root">') ||
    !/<script\b[^>]*\btype="module"/.test(html) ||
    !/rel="modulepreload"/.test(html) ||
    !/rel="stylesheet"/.test(html)
  ) {
    throw new Error(
      'generate-og: Vite asset tags (module script / modulepreload / stylesheet) ' +
        'went missing during head surgery in dist/index.html — update scripts/generate-og.mjs.',
    )
  }
}

// Injects the single static <h1> into the SPA shell's empty #root. `className`
// must be the class the React tree renders for the same heading, so the no-JS
// fallback is visually identical to the live page (the element is discarded by
// createRoot() on mount, so this never affects the running app).
function renderStaticH1(html, h1Text, className) {
  const text = typeof h1Text === 'string' ? h1Text.trim() : ''
  if (!text) {
    throw new Error(
      'generate-og: refusing to emit a page whose static <h1> text is empty ' +
        '(check the article title / site name).',
    )
  }

  // Idempotency: drop a heading written by a previous run, since the baseline
  // may be an already-prerendered dist/index.html.
  const cleaned = cleanHomepagePrerender(html)

  if (!EMPTY_ROOT_DIV_RE.test(cleaned)) {
    throw new Error(
      'generate-og: could not locate the empty <div id="root"></div> insertion ' +
        'point in dist/index.html; the body layout may have changed — update ' +
        'scripts/generate-og.mjs.',
    )
  }

  // escapeAttr is reused deliberately: it also escapes &, < and >, which is
  // what makes the title safe as text content, not just as an attribute value.
  const h1 = `<h1 class="${className}" data-seo-h1="1">${escapeAttr(text)}</h1>`
  const withH1 = cleaned.replace(EMPTY_ROOT_DIV_RE, `<div id="root">${h1}</div>`)

  const h1Count = (withH1.match(/<h1\b/gi) || []).length
  if (h1Count !== 1) {
    throw new Error(
      `generate-og: expected exactly one static <h1> in the generated page, found ${h1Count}.`,
    )
  }

  return withH1
}

// Returns the whole article HTML: the SPA shell with the managed SEO block
// replaced by article-specific metadata. Only the title and data-seo meta/link
// tags change; favicon links, viewport, fonts, CSP and the Vite app
// scripts/CSS remain exactly as in dist/index.html.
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
  assertSpaShell(withLanguage)

  // 5. Static <h1> for no-JS crawlers. `meta.h1` is the translation title the
  //    React ArticleView renders in its own <h1>, so the served HTML and the
  //    live DOM carry the identical heading — never a generic site-wide one.
  return renderStaticH1(withLanguage, meta.h1, ARTICLE_H1_CLASS)
}

function renderHomepageSeo(html, webOrigin) {
  const canonical = new URL('/', webOrigin).href
  const cleaned = html
    .replace(HOMEPAGE_CANONICAL_RE, '')
    .replace(HOMEPAGE_OG_URL_RE, '')
  const title = cleaned.match(/<title\b[^>]*>[\s\S]*?<\/title>/i)?.[0]
  if (!title) {
    throw new Error(
      'generate-og: could not locate the <title> element in dist/index.html.',
    )
  }

  const tags =
    `\n    <link rel="canonical" data-seo="1" href="${escapeAttr(canonical)}" />` +
    `\n    <meta data-seo="1" property="og:url" content="${escapeAttr(canonical)}" />`
  return cleaned.replace(title, (match) => `${match}${tags}`)
}

function renderHomepageHtml(baseline, meta, webOrigin = PRODUCTION_ORIGIN) {
  const homepage = renderHomepageSeo(baseline, webOrigin)
  if (!meta) return renderStaticH1(homepage, SITE_NAME, HOMEPAGE_H1_CLASS)

  const lcpImage =
    meta.image.includes('/storage/v1/object/public/') &&
    !meta.image.includes('?')
      ? meta.image
          .replace('/storage/v1/object/public/', '/storage/v1/render/image/public/')
          .replace(/$/, '?width=640&resize=contain&format=webp&quality=70')
      : meta.image
  const heroUrl = meta.canonical
  const preload =
    `    <link id="home-hero-image-preload" rel="preload" as="image" ` +
    `imagesrcset="${escapeAttr(lcpImage)} 640w, ${escapeAttr(lcpImage.replace(/width=\d+/, 'width=960'))} 960w" ` +
    `imagesizes="(min-width: 64rem) 640px, 100vw" ` +
    `href="${escapeAttr(lcpImage)}" fetchpriority="high" />\n`
  const cleanBaseline = cleanHomepagePrerender(homepage)
  const withPreload = cleanBaseline.replace(
    /(<meta name="viewport"[^>]*>)(\r?\n)/,
    (_match, viewport, lineEnding) =>
      `${viewport}${lineEnding}${preload.trimEnd()}${lineEnding}`,
  )
  const homeHeroData = JSON.stringify({
    id: meta.articleId ?? null,
    slug: meta.slug,
    title: meta.h1,
    excerpt: meta.excerpt,
    coverImage: lcpImage,
    author: {
      slug: meta.authorSlug ?? 'tech-vision-dz',
      name: meta.authorName ?? SITE_NAME,
    },
    readingTimeMinutes: meta.readingTimeMinutes ?? 0,
    category: {
      slug: meta.categorySlug ?? '',
      name: meta.categoryName ?? '',
      description: '',
    },
  }).replace(/</g, '\\u003c')
  const withHeroData = withPreload.replace(
    /(^[ \t]*)<\/head>/m,
    (_match, indentation) =>
      `${indentation}  <script id="home-hero-data" type="application/json">${homeHeroData}</script>\n${indentation}</head>`,
  )
  const heroCategory = meta.categoryName
    ? `<a class="article-card__category" href="${escapeAttr(`/category/${encodeURIComponent(meta.categorySlug)}`)}">${escapeAttr(meta.categoryName)}</a>`
    : ''
  const authorMeta = meta.authorName
    ? `<div class="article-card__meta"><a class="article-card__author" href="${escapeAttr(`/author/${encodeURIComponent(meta.authorSlug)}`)}">${escapeAttr(meta.authorName)}</a><span>·</span><span>${meta.readingTimeMinutes ?? 0} دقائق قراءة</span></div>`
    : ''
  const hero =
    `<section data-homepage-prerendered="1" class="hero-section" aria-label="أهم الأخبار">` +
    `<div class="container">` +
    `<div class="masthead"><div class="masthead__identity">` +
    `<p class="masthead__eyebrow">منصة تقنية جزائرية</p>` +
    `<h1 class="masthead__title" data-seo-h1="1">${escapeAttr(SITE_NAME)}</h1>` +
    `</div></div>` +
    `<div class="hero-editorial">` +
    `<article class="article-card" data-variant="featured">` +
    `<a class="article-card__media" href="${escapeAttr(articlePath('arq', meta.slug))}" aria-label="${escapeAttr(meta.h1)}">` +
    `<img class="article-card__image" ` +
    `src="${escapeAttr(lcpImage)}" ` +
    `srcset="${escapeAttr(lcpImage)} 640w, ${escapeAttr(lcpImage.replace(/width=\d+/, 'width=960'))} 960w" ` +
    `sizes="(min-width: 64rem) 640px, 100vw" ` +
    `alt="${escapeAttr(meta.h1)}" width="640" height="360" ` +
    `loading="eager" fetchpriority="high" decoding="async" />` +
    `</a><div class="article-card__body">` +
    heroCategory +
    `<h2 class="article-card__title"><a href="${escapeAttr(articlePath('arq', meta.slug))}">${escapeAttr(meta.h1)}</a></h2>` +
    `<p class="article-card__excerpt">${escapeAttr(meta.excerpt)}</p>` +
    authorMeta +
    `</div></article></div></div></section>`

  const cleaned = withHeroData.replace(
    EMPTY_ROOT_DIV_RE,
    `<div id="root">${hero}</div>`,
  )
  assertSpaShell(cleaned)
  return cleaned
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
  baseline = cleanHomepagePrerender(baseline)

  const webOrigin = resolveOrigin()
  const config = resolveSupabaseConfig()

  // Homepage. `dist/index.html` IS the SPA shell that Workers serves for `/`,
  // so the no-JS <h1> is injected there in place (the article loop below uses
  // the pristine in-memory `baseline`, so it can never inherit this heading).
  // SITE_NAME is the site name the app itself falls back to
  // (HomePage.tsx: `settings.site_name || 'TECH VISION DZ'`) and is already
  // emitted as this document's og:site_name, so the heading needs no new
  // translation or invented copy. Done before the data phase so the homepage
  // still gets its heading when Supabase is unavailable.
  const homeHtml = renderHomepageHtml(baseline, null, webOrigin)
  assertSpaShell(homeHtml)
  writeFileSync(INDEX_FILE, homeHtml, 'utf8')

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

  if (supabase && rows.length > 0) {
    const featuredRow = selectHomepageArticle(rows)
    if (featuredRow) {
      const featuredMeta = buildMetadata(featuredRow, 'arq', webOrigin, supabase)
      if (
        featuredMeta.ok &&
        featuredMeta.cover &&
        !featuredMeta.video &&
        featuredMeta.authorName &&
        featuredMeta.authorSlug &&
        featuredMeta.categoryName &&
        featuredMeta.categorySlug
      ) {
        const homepageHtml = renderHomepageHtml(homeHtml, featuredMeta, webOrigin)
        writeFileSync(INDEX_FILE, homepageHtml, 'utf8')
      }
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
    `[og] wrote ${written.length} article metadata page(s) + the static <h1> on the ` +
      `homepage (origin: ${webOrigin}, redirects: ${redirects.size})`,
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
  renderHomepageHtml,
  selectHomepageArticle,
  renderStaticH1,
  assertSpaShell,
  HOMEPAGE_H1_CLASS,
  ARTICLE_H1_CLASS,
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