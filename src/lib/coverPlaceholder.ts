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
export function coverPlaceholderUrl(seed?: string | null): string {
  const key = seed || FALLBACK_SEED
  const label = 'TECH VISION DZ'
  const markup =
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'>` +
    `<rect width='1200' height='800' fill='%236366f1'/>` +
    `<text x='600' y='392' text-anchor='middle' ` +
    `font-family='system-ui, sans-serif' font-size='56' font-weight='700' ` +
    `fill='rgba(255,255,255,0.92)' letter-spacing='2'>${label}</text>` +
    `<text x='600' y='470' text-anchor='middle' ` +
    `font-family='system-ui, sans-serif' font-size='34' font-weight='400' ` +
    `fill='rgba(255,255,255,0.7)'>${key}</text>` +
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
