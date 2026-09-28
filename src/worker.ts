// Country oracle Worker (Phase 2C). Minimal Single-Purpose Worker glue:
//
//   * GET /country -> { "country": "DZ" | null } from request.cf.country only.
//   * Everything else   -> env.ASSETS.fetch(request), the untouched Static
//     Assets pipeline (SPA fallback, _headers, _redirects).
//
// Privacy contract (enforced by tests):
//   * reads ONLY request.cf.country — never request.headers, never an IP
//     address (cf-connecting-ip / x-forwarded-for / real-ip), never the user
//     agent or referrer, never serializes request.cf,
//   * sets no cookies and returns only the two documented JSON shapes,
//   * touches no database, contains no credentials and creates no identifiers.

export interface CountryRequest extends Request {
  cf?: { country?: string | null }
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

function countryResponse(country: string | null): Response {
  return new Response(JSON.stringify({ country }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export function handleCountryRequest(request: Request, env: AssetsEnv): Promise<Response> {
  const url = new URL(request.url)
  if (request.method === 'GET' && url.pathname === '/country') {
    const cf = (request as CountryRequest).cf
    return Promise.resolve(countryResponse(normalizeCountryCode(cf?.country)))
  }
  return env.ASSETS.fetch(request)
}

const worker = {
  fetch: (request: Request, env: AssetsEnv): Promise<Response> =>
    handleCountryRequest(request, env),
}

export default worker