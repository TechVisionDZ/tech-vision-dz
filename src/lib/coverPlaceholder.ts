import { toOriginalObjectUrl } from './mediaUrl'

const FALLBACK_SEED = 'tech-vision-dz'

function svgPlaceholder(markup: string): string {
  const encoded = encodeURIComponent(markup)
    .replace(/'/g, '%27')
    .replace(/"/g, "'")
  return `data:image/svg+xml,${encoded}`
}

// Deterministic, local (no network) SVG cover placeholder used whenever an
// article has no cover or a cover object fails to load. Keeping it local
// removes the dependency on external image hosts (e.g. picsum.photos) that can
// break demo images and renders consistently in light/dark themes.
// The SVG markup is URI-encoded as a whole, so it must contain literal
// characters: a pre-encoded `%23` would survive as the four characters `%236`
// after one decode and the fill would be invalid (the rect then paints black).
// The seed is article-controlled text, so it is XML-escaped and shortened to
// what the artwork can actually fit instead of running past both edges.
function placeholderSeed(seed: string): string {
  const escaped = seed
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&apos;')
    .replace(/"/g, '&quot;')
  const limit = 38
  return escaped.length > limit ? `${escaped.slice(0, limit).trimEnd()}…` : escaped
}

export function coverPlaceholderUrl(seed?: string | null): string {
  const key = placeholderSeed(seed || FALLBACK_SEED)
  const label = 'TECH VISION DZ'
  const markup =
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'>` +
    `<rect width='1200' height='800' fill='#6366f1'/>` +
    `<text x='600' y='392' text-anchor='middle' ` +
    `font-family='system-ui, sans-serif' font-size='56' font-weight='700' ` +
    `fill='rgba(255,255,255,0.92)' letter-spacing='2'>${label}</text>` +
    `<text x='600' y='470' text-anchor='middle' ` +
    `font-family='system-ui, sans-serif' font-size='34' font-weight='400' ` +
    `fill='rgba(255,255,255,0.7)'>${key}</text>` +
    `</svg>`
  return svgPlaceholder(markup)
}

// Video poster used when a video card has no explicit thumbnail, no editorial
// cover and no provider still. Unlike the plain cover placeholder this is a
// 16:9 cinematic card with the brand gradient and a play mark, so a video
// listing reads as video instead of a flat dark rectangle.
export function videoPlaceholderUrl(
  seed?: string | null,
  label?: string | null,
): string {
  const key = placeholderSeed(seed || FALLBACK_SEED)
  const eyebrow = placeholderSeed(label || 'TECH VISION DZ').toUpperCase()
  const markup =
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='675' viewBox='0 0 1200 675'>` +
    `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
    `<stop offset='0' stop-color='#1d4ed8'/>` +
    `<stop offset='0.55' stop-color='#4f46e5'/>` +
    `<stop offset='1' stop-color='#0f766e'/>` +
    `</linearGradient></defs>` +
    `<rect width='1200' height='675' fill='url(#g)'/>` +
    `<circle cx='1010' cy='110' r='190' fill='rgba(255,255,255,0.06)'/>` +
    `<circle cx='170' cy='590' r='150' fill='rgba(255,255,255,0.05)'/>` +
    `<circle cx='600' cy='300' r='56' fill='rgba(8,14,28,0.28)' ` +
    `stroke='rgba(255,255,255,0.9)' stroke-width='3'/>` +
    `<path d='M588 276 L588 324 L626 300 Z' fill='#fff'/>` +
    `<text x='600' y='412' text-anchor='middle' ` +
    `font-family='system-ui, sans-serif' font-size='34' font-weight='700' ` +
    `fill='rgba(255,255,255,0.94)' letter-spacing='1'>${eyebrow}</text>` +
    `<text x='600' y='452' text-anchor='middle' ` +
    `font-family='system-ui, sans-serif' font-size='22' font-weight='400' ` +
    `fill='rgba(255,255,255,0.68)'>${key}</text>` +
    `</svg>`
  return svgPlaceholder(markup)
}

// Shared handler: swap a broken/missing cover for the local placeholder.
//
// When the current src is a transformed Supabase derivative, the first failure
// retries the untransformed original object. This keeps the pre-transform
// behaviour intact (a transform outage degrades to the real image) and still
// resolves to the placeholder if the object itself is missing. The marker
// attribute guarantees the retry happens at most once, so a failing original
// cannot loop.
export function onCoverImageError(
  event: { currentTarget: HTMLImageElement },
  seed?: string | null,
): void {
  const img = event.currentTarget
  // A responsive cover carries a srcset; changing only `src` would leave the
  // browser free to keep using a failing candidate, so the fallback must drop
  // the responsive attributes before it swaps the source.
  img.removeAttribute('srcset')
  img.removeAttribute('sizes')
  if (img.dataset.mediaFallback !== 'original') {
    const original = toOriginalObjectUrl(img.currentSrc || img.src)
    if (original && original !== img.src) {
      img.dataset.mediaFallback = 'original'
      img.src = original
      return
    }
  }
  const fallback = coverPlaceholderUrl(seed)
  if (img.src !== fallback) {
    img.src = fallback
  }
}
