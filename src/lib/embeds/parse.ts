// Strict, allowlist-based parsing and validation for embedded content URLs.
//
// Security model
//   * The admin pastes a raw URL. This module is the ONLY entry point that
//     turns raw text into a renderable embed.
//   * Only https:// URLs on the supported platforms' exact hostnames are
//     accepted. Protocol-relative, http, javascript:, data:, file: and
//     arbitrary external domains are always rejected.
//   * Every accepted URL must match the platform-specific URL structure and a
//     platform-specific identifier pattern. The identifier is extracted by the
//     application itself; the raw URL is never turned into markup.
//   * Stored body markers (serialized JSON lines) are NOT trusted. parseEmbedLine
//     re-parses and re-validates the embedded URL on every read and returns the
//     freshly validated embed (or null, in which case the line renders as plain
//     escaped text).

import type {
  ArticleContentBlock,
  EmbedPlatform,
  FacebookEmbed,
  FacebookEmbedKind,
  InstagramEmbed,
  InstagramEmbedKind,
  TiktokEmbed,
  ValidEmbed,
  XEmbed,
  YoutubeEmbed,
} from './types'

const MAX_INPUT_LENGTH = 2048

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
])
const FACEBOOK_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
])
const TWITTER_HOSTS = new Set([
  'x.com',
  'www.x.com',
  'twitter.com',
  'www.twitter.com',
])
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com'])
const TIKTOK_HOSTS = new Set(['tiktok.com', 'www.tiktok.com'])

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,20}$/
const FACEBOOK_ID_RE = /^\d{5,30}$/
const X_TWEET_ID_RE = /^\d{1,25}$/
const X_USERNAME_RE = /^[A-Za-z0-9_]{1,15}$/
const INSTAGRAM_CODE_RE = /^[A-Za-z0-9_-]{5,40}$/
const TIKTOK_USERNAME_RE = /^@[A-Za-z0-9_.-]{1,24}$/
const TIKTOK_ID_RE = /^\d{10,30}$/

function youtubeEmbed(url: URL): YoutubeEmbed | null {
  const id = youtubeVideoId(url)
  if (!id) {
    return null
  }
  return {
    type: 'embed',
    platform: 'youtube',
    url: url.href,
    embedId: id,
  }
}

export function youtubeVideoId(url: URL): string | null {
  if (url.hostname === 'youtu.be') {
    const match = /^\/([A-Za-z0-9_-]{6,20})\/?$/.exec(url.pathname)
    return match ? match[1] : null
  }
  const path = url.pathname
  if (path === '/watch' || path === '/watch/') {
    const v = url.searchParams.get('v')
    return v && YOUTUBE_ID_RE.test(v) ? v : null
  }
  const match = /^\/(shorts|embed|live)\/([A-Za-z0-9_-]{6,20})\/?$/.exec(path)
  return match ? match[2] : null
}

const FACEBOOK_OWNER_RE = /^[A-Za-z0-9_.-]{1,50}$/

function facebookEmbed(url: URL): FacebookEmbed | null {
  const path = url.pathname.replace(/\/+$/, '')
  if (path === '/permalink.php') {
    const storyFbid = url.searchParams.get('story_fbid')
    const id = url.searchParams.get('id')
    if (
      storyFbid &&
      id &&
      FACEBOOK_ID_RE.test(storyFbid) &&
      FACEBOOK_ID_RE.test(id)
    ) {
      return facebookResult(url, storyFbid, 'post')
    }
    return null
  }
  const postMatch =
    /^\/([^/]+)\/(posts)\/(\d{5,30})(?:\/.*)?$/.exec(path)
  if (postMatch && FACEBOOK_OWNER_RE.test(postMatch[1])) {
    return facebookResult(url, postMatch[3], 'post')
  }
  const videoMatch =
    /^\/([^/]+)\/(videos)\/(\d{5,30})(?:\/.*)?$/.exec(path)
  if (videoMatch && FACEBOOK_OWNER_RE.test(videoMatch[1])) {
    return facebookResult(url, videoMatch[3], 'video')
  }
  const reelMatch =
    /^\/(?:([^/]+)\/reels?|reel)\/(\d{5,30})(?:\/.*)?$/.exec(path)
  if (reelMatch && (!reelMatch[1] || FACEBOOK_OWNER_RE.test(reelMatch[1]))) {
    return facebookResult(url, reelMatch[2], 'reel')
  }
  return null
}

function facebookResult(
  url: URL,
  embedId: string,
  fbKind: FacebookEmbedKind,
): FacebookEmbed {
  return { type: 'embed', platform: 'facebook', url: url.href, embedId, fbKind }
}

function xEmbed(url: URL): XEmbed | null {
  const path = url.pathname.replace(/\/+$/, '')
  const match = /^\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})$/.exec(path)
  if (!match) {
    return null
  }
  if (!X_USERNAME_RE.test(match[1]) || !X_TWEET_ID_RE.test(match[2])) {
    return null
  }
  return {
    type: 'embed',
    platform: 'x',
    url: url.href,
    embedId: match[2],
  }
}

function instagramEmbed(url: URL): InstagramEmbed | null {
  const path = url.pathname.replace(/\/+$/, '')
  const match = /^\/(p|reel)\/([A-Za-z0-9_-]{5,40})$/.exec(path)
  if (!match) {
    return null
  }
  if (!INSTAGRAM_CODE_RE.test(match[2])) {
    return null
  }
  const igKind: InstagramEmbedKind = match[1] === 'reel' ? 'reel' : 'post'
  return {
    type: 'embed',
    platform: 'instagram',
    url: url.href,
    embedId: match[2],
    igKind,
  }
}

function tiktokEmbed(url: URL): TiktokEmbed | null {
  const path = url.pathname.replace(/\/+$/, '')
  const match = /^\/(@[A-Za-z0-9_.-]{1,24})\/video\/(\d{10,30})$/.exec(path)
  if (!match) {
    return null
  }
  if (!TIKTOK_USERNAME_RE.test(match[1]) || !TIKTOK_ID_RE.test(match[2])) {
    return null
  }
  return {
    type: 'embed',
    platform: 'tiktok',
    url: url.href,
    embedId: match[2],
  }
}

/**
 * Validate a raw administrator-provided URL and return a trusted embedded
 * representation, or null when the URL is not a supported, strictly-valid
 * embed URL.
 */
export function parseEmbedUrl(input: string): ValidEmbed | null {
  if (typeof input !== 'string') {
    return null
  }
  const raw = input.trim()
  if (raw.length === 0 || raw.length > MAX_INPUT_LENGTH) {
    return null
  }
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'https:') {
    return null
  }
  if (url.username !== '' || url.password !== '') {
    return null
  }
  const host = url.hostname
  if (YOUTUBE_HOSTS.has(host)) {
    return youtubeEmbed(url)
  }
  if (FACEBOOK_HOSTS.has(host)) {
    return facebookEmbed(url)
  }
  if (TWITTER_HOSTS.has(host)) {
    return xEmbed(url)
  }
  if (INSTAGRAM_HOSTS.has(host)) {
    return instagramEmbed(url)
  }
  if (TIKTOK_HOSTS.has(host)) {
    return tiktokEmbed(url)
  }
  return null
}

/**
 * Serialize a validated embed into the single-line marker inserted into the
 * article body. The marker is data only — it is re-parsed and re-validated by
 * parseEmbedLine before it ever reaches the render layer.
 */
export function serializeEmbedLine(embed: ValidEmbed): string {
  const base = {
    type: 'embed',
    platform: embed.platform,
    url: embed.url,
    embedId: embed.embedId,
  }
  if (embed.platform === 'facebook') {
    return JSON.stringify({ ...base, fbKind: embed.fbKind })
  }
  if (embed.platform === 'instagram') {
    return JSON.stringify({ ...base, igKind: embed.igKind })
  }
  return JSON.stringify(base)
}

function isEmbedPlatform(value: unknown): value is EmbedPlatform {
  return (
    value === 'youtube' ||
    value === 'facebook' ||
    value === 'x' ||
    value === 'instagram' ||
    value === 'tiktok'
  )
}

/**
 * Read a body line back and return a freshly-validated embed, or null. The
 * stored JSON is never trusted: the embedded URL is passed through the full
 * strict validation again and must produce an identical platform + id.
 */
export function parseEmbedLine(line: string): ValidEmbed | null {
  if (typeof line !== 'string') {
    return null
  }
  const trimmed = line.trim()
  if (trimmed.length === 0 || trimmed[0] !== '{' || trimmed.at(-1) !== '}') {
    return null
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return null
  }
  const obj = parsed as Record<string, unknown>
  if (obj.type !== 'embed') {
    return null
  }
  if (!isEmbedPlatform(obj.platform)) {
    return null
  }
  const candidate = parseEmbedUrl(typeof obj.url === 'string' ? obj.url : '')
  if (!candidate || candidate.platform !== obj.platform) {
    return null
  }
  if (typeof obj.embedId !== 'string' || obj.embedId !== candidate.embedId) {
    return null
  }
  return candidate
}

// Lightweight block markers. Bodies stay plain text: a line is only treated as
// a heading/list/quote when it uses an explicit, unambiguous marker, so older
// articles with ordinary prose render exactly as before.
const HEADING_RE = /^(#{2,3})\s+(\S.*)$/
const BULLET_RE = /^[-*]\s+(\S.*)$/
const ORDERED_RE = /^\d{1,3}[.)]\s+(\S.*)$/
const QUOTE_RE = /^>\s?(.*)$/

/**
 * Split an article body into typed blocks. Embeds keep absolute priority: a
 * valid, re-validated marker line is always an embed. Otherwise consecutive
 * bullet/ordered lines collapse into one list, consecutive quote lines into one
 * quotation, and blank lines separate blocks.
 */
export function parseArticleLines(lines: string[]): ArticleContentBlock[] {
  const blocks: ArticleContentBlock[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let quoteLines: string[] | null = null

  const flushList = () => {
    if (list) {
      blocks.push({ type: 'list', ordered: list.ordered, items: list.items })
      list = null
    }
  }
  const flushQuote = () => {
    if (quoteLines) {
      const text = quoteLines.join('\n').trim()
      if (text) blocks.push({ type: 'quote', text })
      quoteLines = null
    }
  }
  const flushAll = () => {
    flushList()
    flushQuote()
  }

  for (const raw of lines) {
    const line = typeof raw === 'string' ? raw.trim() : ''

    const embed = parseEmbedLine(line)
    if (embed) {
      flushAll()
      blocks.push({ type: 'embed', embed })
      continue
    }

    if (!line) {
      flushAll()
      continue
    }

    const heading = HEADING_RE.exec(line)
    if (heading) {
      flushAll()
      blocks.push({
        type: 'heading',
        level: heading[1].length === 2 ? 2 : 3,
        text: heading[2].trim(),
      })
      continue
    }

    const quoted = QUOTE_RE.exec(line)
    if (quoted) {
      flushList()
      if (!quoteLines) quoteLines = []
      quoteLines.push(quoted[1].trim())
      continue
    }

    const bullet = BULLET_RE.exec(line)
    const ordered = bullet ? null : ORDERED_RE.exec(line)
    if (bullet || ordered) {
      flushQuote()
      const isOrdered = Boolean(ordered)
      if (list && list.ordered !== isOrdered) flushList()
      if (!list) list = { ordered: isOrdered, items: [] }
      list.items.push((bullet?.[1] ?? ordered?.[1] ?? '').trim())
      continue
    }

    flushAll()
    blocks.push({ type: 'paragraph', text: line })
  }

  flushAll()
  return blocks
}