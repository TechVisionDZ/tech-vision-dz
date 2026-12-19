// Country oracle + not-found status Worker.
//
//   * GET /country -> { "country": "DZ" | null } from request.cf.country only.
//   * Every other request -> env.ASSETS.fetch(request), the static assets
//     pipeline (SPA fallback, _headers, _redirects), with one exception:
//     a page navigation to a path that cannot be an application route is
//     returned with HTTP 404 instead of the 200 the SPA fallback would give it.
//
// Why the 404 gate exists
//   `not_found_handling: single-page-application` serves index.html with status
//   200 for any unmatched path, so /this-route-does-not-exist-12345 looked like
//   a valid page to crawlers (a "soft 404") and polluted search results. The
//   Worker runs first for page navigations (see run_worker_first in
//   wrangler.jsonc; assets are excluded, so they stay asset-first and unbilled),
//   keeps the SPA body so React still renders its NotFoundPage, and only
//   rewrites the status.
//
// Why an allowlist rather than checking prerendered files
//   Prerendered article pages and the SPA fallback both return text/html, so a
//   response cannot tell us whether a URL is real. Article slugs also change
//   between the 45-minute prerender deploys, so a file-existence check would
//   404 freshly published articles. The route *shapes* below mirror
//   src/App.tsx and are therefore stable.
//
// Privacy contract (enforced by tests):
//   * the /country path reads ONLY request.cf.country — never request.headers,
//     never an IP address (cf-connecting-ip / x-forwarded-for / real-ip), never
//     the user agent or referrer, never serializes request.cf,
//   * sets no cookies and returns only the documented JSON shapes,
//   * touches no database, contains no credentials and creates no identifiers.

export interface CountryRequest extends Request {
  cf?: { country?: string | null }
}

export interface GeoRequest extends Request {
  cf?: {
    country?: string | null
    city?: string | null
    region?: string | null
    latitude?: string | number | null
    longitude?: string | number | null
    timezone?: string | null
  }
}

export interface VisitorGeo {
  country: string | null
  city: string | null
  region: string | null
  latitude: number | null
  longitude: number | null
  timezone: string | null
}

export interface AssetsEnv {
  ASSETS: {
    fetch(input: Request): Promise<Response>
  }
}

export function normalizeCountryCode(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const code = value.trim().toUpperCase()
  return /^[A-Z]{2}$/.test(code) ? code : null
}

function normalizePlaceName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const name = value.trim()
  return name.length > 0 && name.length <= 120 ? name : null
}

function normalizeCoordinate(
  value: unknown,
  min: number,
  max: number,
): number | null {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return null
  }
  // ~110 m precision is plenty for prayer-time calculation and avoids
  // shipping a precise home address back to the browser.
  return Math.round(parsed * 1000) / 1000
}

function normalizeTimeZone(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const zone = value.trim()
  if (zone.length === 0 || zone.length > 64) {
    return null
  }
  return /^UTC$|^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)+$/.test(zone)
    ? zone
    : null
}

// Exact public routes from src/App.tsx. '/privacy' is the legacy client-side
// redirect to '/privacy-policy'; '/404' is reachable directly.
const EXACT_APP_PATHS = new Set([
  '/',
  '/news',
  '/about',
  '/contact',
  '/sources',
  '/app',
  '/app/privacy',
  '/app/terms',
  '/Noor',
  '/Noor/Privacy',
  '/Noor/Terms',
  '/noor',
  '/noor/privacy',
  '/Notey',
  '/Notey/Privacy',
  '/Notey/Terms',
  '/TechyPlayer',
  '/TechyPlayer/Privacy',
  '/TechyPlayer/Terms',
  '/techyplayer',
  '/techyplayer/privacy',
  '/techyplayer/terms',
  '/privacy',
  '/privacy-policy',
  '/terms',
  '/copyright-policy',
  '/search',
  '/chat',
  '/prayer-times',
  '/404',
  '/newsletter/unsubscribe',
  '/auth/login',
  '/auth/register',
  '/auth/forgot',
  '/auth/mfa',
  '/account/recover',
  '/account',
  '/admin',
  '/admin/login',
])

// Dynamic route shapes. Trailing slashes are stripped before matching, so the
// prerendered '/article/<slug>/' form and the legacy '/article/<slug>' alias
// both hit here.
const APP_PATH_PREFIXES = [
  '/article/',
  '/ar/article/',
  '/en/article/',
  '/fr/article/',
  '/ru/article/',
  '/category/',
  '/author/',
  '/tag/',
  '/go/',
  '/admin/',
  '/auth/',
  '/account/',
  '/newsletter/',
  '/app/',
  '/Noor/',
  '/noor/',
  '/Notey/',
  '/TechyPlayer/',
  '/techyplayer/',
]

function normalizePath(pathname: string): string {
  if (pathname.length <= 1) {
    return pathname
  }
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed.length > 0 ? trimmed : '/'
}

// True when the path can be handled by the client router. Anything else is a
// URL the application has no route for, so the served shell must carry a 404.
export function isKnownAppPath(pathname: string): boolean {
  const path = normalizePath(pathname)
  if (EXACT_APP_PATHS.has(path)) {
    return true
  }
  return APP_PATH_PREFIXES.some((prefix) => path.startsWith(prefix))
}

function countryResponse(country: string | null): Response {
  return new Response(JSON.stringify({ country }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export function buildVisitorGeo(cf: GeoRequest['cf']): VisitorGeo {
  return {
    country: normalizeCountryCode(cf?.country),
    city: normalizePlaceName(cf?.city),
    region: normalizePlaceName(cf?.region),
    latitude: normalizeCoordinate(cf?.latitude, -90, 90),
    longitude: normalizeCoordinate(cf?.longitude, -180, 180),
    timezone: normalizeTimeZone(cf?.timezone),
  }
}

function geoResponse(geo: VisitorGeo): Response {
  return new Response(JSON.stringify(geo), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

function isCountryRequest(request: Request, url: URL): boolean {
  return request.method === 'GET' && url.pathname === '/country'
}

function isGeoRequest(request: Request, url: URL): boolean {
  return request.method === 'GET' && url.pathname === '/geo'
}

function isHtmlResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type') ?? ''
  return contentType.toLowerCase().includes('text/html')
}

function isPrivateAppPath(pathname: string): boolean {
  const path = normalizePath(pathname)
  return (
    path === '/search' ||
    path.startsWith('/auth/') ||
    path === '/account' ||
    path.startsWith('/account/') ||
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/newsletter/unsubscribe'
  )
}

// Serves the asset response unchanged, except for a page navigation the router
// cannot resolve: the same SPA shell is returned with a 404 status so the URL is
// not indexed as a valid page while React still renders the not-found view.
async function assetResponse(
  request: Request,
  env: AssetsEnv,
  url: URL,
): Promise<Response> {
  const response = await env.ASSETS.fetch(request)
  const isNavigation = request.method === 'GET' || request.method === 'HEAD'
  if (!isNavigation || !isHtmlResponse(response)) {
    return response
  }
  if (!isKnownAppPath(url.pathname)) {
    const headers = new Headers(response.headers)
    headers.set('cache-control', 'no-store')
    headers.set('x-robots-tag', 'noindex')
    return new Response(request.method === 'HEAD' ? null : response.body, {
      status: 404,
      statusText: 'Not Found',
      headers,
    })
  }
  if (isPrivateAppPath(url.pathname)) {
    const headers = new Headers(response.headers)
    headers.set('x-robots-tag', 'noindex,follow')
    return new Response(request.method === 'HEAD' ? null : response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
  return response
}

export function handleRequest(
  request: Request,
  env: AssetsEnv,
): Promise<Response> {
  const url = new URL(request.url)
  if (isCountryRequest(request, url)) {
    const cf = (request as CountryRequest).cf
    return Promise.resolve(countryResponse(normalizeCountryCode(cf?.country)))
  }
  if (isGeoRequest(request, url)) {
    const cf = (request as GeoRequest).cf
    return Promise.resolve(geoResponse(buildVisitorGeo(cf)))
  }
  return assetResponse(request, env, url)
}

const worker = {
  fetch: (request: Request, env: AssetsEnv): Promise<Response> =>
    handleRequest(request, env),
}

export default worker
