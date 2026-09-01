// Returns the current site origin, falling back to a default when running
// outside a browser (e.g. SSR/prerender or tests) where `window` is undefined.
const FALLBACK_ORIGIN = ''

export function getSiteOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return FALLBACK_ORIGIN
}

export function articleUrl(slug: string): string {
  const origin = getSiteOrigin()
  const path = `/article/${slug}`
  return origin ? `${origin}${path}` : path
}
