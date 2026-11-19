// Video preview images for the listing cards (home, category, author, tag,
// search and related-article surfaces all render the same ArticleCard).
//
// Privacy model
//   * Nothing here fetches, scrapes or parses a provider page. The only remote
//     stills are YouTube's official `img.youtube.com` endpoints, built from an
//     id that has already passed `youtubeVideoId` validation.
//   * Facebook, Instagram, TikTok and X have no public, authorisation-free
//     thumbnail endpoint, so those cards use the CMS thumbnail / editorial
//     cover and then a fully local SVG poster.
//   * No iframe, <video>, autoplay or tracking pixel is produced; the card only
//     ever renders one <img> (plus decorative overlays).
//
// Priority (as required by the brief)
//   1. An explicit thumbnail carried in the article's video metadata.
//   2. The existing editorial cover image.
//   3. A real frame extracted from the uploaded MP4 (see
//      scripts/generate-video-thumbnails.mjs and `./videoPosterManifest`).
//   4. A supported provider still (YouTube, best quality first).
//   5. A polished local poster — never a black rectangle.

import type { Article } from '../types'
import { videoPlaceholderUrl } from './coverPlaceholder'
import { youtubeVideoId } from './embeds/parse'
import { extractedVideoPoster } from './videoPosterManifest'

const MAX_THUMBNAIL_URL_LENGTH = 2048

// public/_headers already allows `img-src https://img.youtube.com`; that origin
// serves every quality below, including the auto-generated ones.
const YOUTUBE_THUMBNAIL_HOST = 'img.youtube.com'

// Highest quality first. `maxresdefault` and `sddefault` are absent for some
// uploads (old or vertical videos), while `hqdefault` always exists, so the card
// walks the list on load errors.
const YOUTUBE_QUALITIES = [
  'maxresdefault',
  'sddefault',
  'hqdefault',
  'mqdefault',
] as const

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,20}$/

const YOUTUBE_HOSTNAMES = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
])

// The mapper substitutes this local SVG whenever an article has no cover, so a
// `data:image/svg+xml` cover means "no editorial cover" rather than "a picture".
export function isGeneratedCover(src: string | null | undefined): boolean {
  return !src || src.startsWith('data:image/svg+xml')
}

// Validate an explicitly configured thumbnail URL. Only absolute https URLs
// without credentials are accepted; javascript:, data:, http: and
// protocol-relative values are rejected instead of being repaired.
export function safeThumbnailUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const raw = value.trim()
  if (!raw || raw.length > MAX_THUMBNAIL_URL_LENGTH) {
    return null
  }
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') {
    return null
  }
  if (parsed.username || parsed.password) {
    return null
  }
  return parsed.href
}

// Official YouTube still URLs for a validated video id, best quality first.
// Every candidate is built from the id itself, never from raw pasted text.
export function youtubeThumbnailUrls(videoId: string | null | undefined): string[] {
  if (typeof videoId !== 'string' || !YOUTUBE_ID_RE.test(videoId)) {
    return []
  }
  return YOUTUBE_QUALITIES.map(
    (quality) => `https://${YOUTUBE_THUMBNAIL_HOST}/vi/${videoId}/${quality}.jpg`,
  )
}

// Resolve the id of a YouTube embed URL, accepting the same watch / youtu.be /
// shorts / embed / live shapes the in-article player accepts. Non-YouTube hosts
// and malformed URLs return null (no provider still is attempted).
export function youtubeEmbedVideoId(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const raw = value.trim()
  if (!raw || raw.length > MAX_THUMBNAIL_URL_LENGTH) {
    return null
  }
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password) {
    return null
  }
  if (!YOUTUBE_HOSTNAMES.has(url.hostname)) {
    return null
  }
  return youtubeVideoId(url)
}

// Ordered list of image sources for a video card. The list is never empty: the
// last entry is always the local poster, so a card can never end up as a broken
// or black box. Duplicates are collapsed without changing the order.
export function videoThumbnailSources(article: Article): string[] {
  const sources: string[] = []
  const video = article.video ?? null

  const explicit = video ? safeThumbnailUrl(video.thumbnail) : null
  if (explicit) {
    sources.push(explicit)
  }

  if (!isGeneratedCover(article.coverImage)) {
    sources.push(article.coverImage)
  }

  if (video?.kind === 'upload') {
    const frame = extractedVideoPoster(video.storagePath)
    if (frame) {
      sources.push(frame)
    }
  }

  if (video?.kind === 'embed') {
    sources.push(...youtubeThumbnailUrls(youtubeEmbedVideoId(video.url)))
  }

  sources.push(
    videoPlaceholderUrl(article.slug || article.id, article.category?.name),
  )

  const seen = new Set<string>()
  return sources.filter((source) => {
    if (seen.has(source)) {
      return false
    }
    seen.add(source)
    return true
  })
}
