import { describe, expect, it, vi } from 'vitest'
import worker, {
  handleRequest,
  isKnownAppPath,
  normalizeCountryCode,
} from '../worker'

import wranglerConfig from '../../wrangler.jsonc?raw'
import publicLayoutSource from '../layouts/PublicLayout.tsx?raw'
import appSource from '../../src/App.tsx?raw'
import workerSource from '../worker.ts?raw'

function cfRequest(
  url: string,
  cf: Record<string, unknown> | undefined,
  init?: RequestInit,
): Request {
  const request = new Request(url, init)
  if (cf !== undefined) {
    Object.defineProperty(request, 'cf', { value: cf, configurable: true })
  }
  return request
}

function makeEnv() {
  // Realistic content types: the not-found gate only rewrites HTML navigations,
  // so non-HTML asset paths must look like assets here.
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = input instanceof Request ? new URL(input.url) : new URL(input)
    const path = url.pathname
    const contentType = path.endsWith('.js')
      ? 'application/javascript'
      : path.endsWith('.txt') || path.endsWith('.xml')
        ? 'text/plain'
        : 'text/html'
    return new Response(`asset:${path}`, {
      status: 200,
      headers: { 'content-type': contentType },
    })
  })
  return { env: { ASSETS: { fetch: fetchMock } }, fetchMock }
}

describe('normalizeCountryCode', () => {
  it('keeps a valid two-letter code as-is', () => {
    expect(normalizeCountryCode('DZ')).toBe('DZ')
    expect(normalizeCountryCode('FR')).toBe('FR')
  })

  it('uppercases and trims valid codes', () => {
    expect(normalizeCountryCode('dz')).toBe('DZ')
    expect(normalizeCountryCode('  fr  ')).toBe('FR')
  })

  it('rejects anything that is not exactly two letters', () => {
    for (const value of ['DZA', 'D', '', 'd-1', ' D', 'd1', 'D11', '42'] as const) {
      expect(normalizeCountryCode(value)).toBeNull()
    }
  })

  it('rejects non-string values', () => {
    for (const value of [null, undefined, 42, {}, ['DZ']]) {
      expect(normalizeCountryCode(value)).toBeNull()
    }
  })
})

describe('GET /country', () => {
  it('returns the two-letter country extracted from request.cf.country', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/country', { country: 'DZ' })

    const response = await handleRequest(request, env)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/json')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('set-cookie')).toBeNull()
    await expect(response.json()).resolves.toEqual({ country: 'DZ' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('normalizes a lowercase country to uppercase', async () => {
    const { env } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/country', { country: 'dz' })

    const response = await handleRequest(request, env)

    await expect(response.json()).resolves.toEqual({ country: 'DZ' })
  })

  it('responds with a null country when request.cf is absent', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/country', undefined)

    const response = await handleRequest(request, env)

    await expect(response.json()).resolves.toEqual({ country: null })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('responds with a null country when the code is not exactly two letters', async () => {
    for (const country of [null, 42, 'DZA', 'dz1', 'not-a-country']) {
      const { env } = makeEnv()
      const request = cfRequest('https://techvisiondz.com/country', { country })

      const response = await handleRequest(request, env)

      await expect(response.json()).resolves.toEqual({ country: null })
    }
  })

  it('serializes only the country property and nothing else', async () => {
    const { env } = makeEnv()
    const request = cfRequest(
      'https://techvisiondz.com/country',
      { country: 'FR', region: 'NA', metroCode: 999, asOrganization: 'x' },
    )

    const response = await handleRequest(request, env)

    const body = (await response.json()) as Record<string, unknown>
    expect(Object.keys(body)).toEqual(['country'])
    expect(body).toEqual({ country: 'FR' })
  })

  it('exposes a fetch handler on the default worker export', () => {
    expect(typeof worker.fetch).toBe('function')
  })
})

describe('every other request is forwarded to the static assets', () => {
  it.each([
    '/',
    '/news',
    '/admin',
    '/auth/login',
    '/account',
    '/go/play-store',
    '/article/some-article-slug',
    '/assets/index-D8X.js',
    '/robots.txt',
    '/sitemap.xml',
  ])('forwards GET %s', async (pathname) => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest(`https://techvisiondz.com${pathname}`, undefined)

    const response = await handleRequest(request, env)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(request)
    expect(response.status).toBe(200)
    await expect(response.text()).resolves.toBe(`asset:${pathname}`)
  })

  it('forwards non-GET requests for /country (the oracle is strictly GET)', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/country', undefined, {
      method: 'POST',
    })

    const response = await handleRequest(request, env)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(response.headers.get('content-type')).toBe('text/html')
  })
})

describe('not-found routing', () => {
  it.each([
    '/',
    '/news',
    '/article/some-slug/',
    '/en/article/some-slug/',
    '/ru/article/some-slug/',
    '/category/tech',
    '/author/amin',
    '/tag/ai',
    '/go/play-store',
    '/go/d/app-apk',
    '/admin/articles',
    '/account/saved',
    '/auth/login',
    '/privacy',
    '/Noor/Privacy',
    '/TechyPlayer',
    '/TechyPlayer/Privacy',
    '/TechyPlayer/Terms',
    '/newsletter/unsubscribe',
  ])('recognises %s as an application route', (pathname) => {
    expect(isKnownAppPath(pathname)).toBe(true)
  })

  it.each([
    '/this-route-does-not-exist-12345',
    '/wp-admin',
    '/random/thing',
    '/article',
    '/en/article',
    '/country/',
    '/assets/index-D8X.js',
    '/index.php',
  ])('rejects %s as an application route', (pathname) => {
    expect(isKnownAppPath(pathname)).toBe(false)
  })

  it('normalises trailing slashes before matching', () => {
    expect(isKnownAppPath('/news/')).toBe(true)
    expect(isKnownAppPath('/article/some-slug/')).toBe(true)
    expect(isKnownAppPath('/nope/')).toBe(false)
  })

  it('returns a real 404 with the SPA shell for an unknown HTML navigation', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest(
      'https://techvisiondz.com/this-route-does-not-exist-12345',
      undefined,
    )

    const response = await handleRequest(request, env)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(response.status).toBe(404)
    expect(response.headers.get('x-robots-tag')).toBe('noindex')
    expect(response.headers.get('cache-control')).toBe('no-store')
    // The body stays the app shell so React Router renders NotFoundPage.
    expect(response.headers.get('content-type')).toBe('text/html')
    await expect(response.text()).resolves.toBe(
      'asset:/this-route-does-not-exist-12345',
    )
  })

  it('keeps a known SPA route at 200 even though it is served by the fallback', async () => {
    const { env } = makeEnv()
    const response = await handleRequest(
      cfRequest('https://techvisiondz.com/news', undefined),
      env,
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('x-robots-tag')).toBeNull()
  })

  it.each(['/search', '/auth/login', '/account', '/account/saved', '/admin', '/newsletter/unsubscribe'])(
    'marks private or utility route %s with x-robots-tag noindex',
    async (pathname) => {
      const { env } = makeEnv()
      const response = await handleRequest(
        cfRequest(`https://techvisiondz.com${pathname}`, undefined),
        env,
      )

      expect(response.status).toBe(200)
      expect(response.headers.get('x-robots-tag')).toBe('noindex,follow')
    },
  )

  it('does not downgrade a prerendered article page', async () => {
    const { env } = makeEnv()
    const response = await handleRequest(
      cfRequest('https://techvisiondz.com/article/some-slug/', undefined),
      env,
    )

    expect(response.status).toBe(200)
  })

  it('never rewrites a non-HTML response to 404', async () => {
    const { env } = makeEnv()
    const response = await handleRequest(
      cfRequest('https://techvisiondz.com/missing-asset.js', undefined),
      env,
    )

    expect(response.status).toBe(200)
  })

  it('answers HEAD navigations with a 404 and no body', async () => {
    const { env } = makeEnv()
    const response = await handleRequest(
      cfRequest('https://techvisiondz.com/nope', undefined, { method: 'HEAD' }),
      env,
    )

    expect(response.status).toBe(404)
    await expect(response.text()).resolves.toBe('')
  })
})

describe('privacy contract', () => {
  it('never reads a request header on the /country path', async () => {
    const { env } = makeEnv()
    const headers = new Headers({ 'content-type': 'text/plain' })
    Object.defineProperty(headers, 'get', {
      value: vi.fn(headers.get.bind(headers)),
      configurable: true,
    })
    const request = cfRequest('https://techvisiondz.com/country', { country: 'DZ' }, {
      headers,
    })
    const getSpy = vi.mocked(headers.get as unknown as ReturnType<typeof vi.fn>)
    getSpy.mockClear()

    await handleRequest(request, env)

    expect(getSpy).not.toHaveBeenCalled()
  })

  it('sets no cookie header on any response path', async () => {
    const { env } = makeEnv()
    const countryResponse = await handleRequest(
      cfRequest('https://techvisiondz.com/country', { country: 'DZ' }),
      env,
    )
    expect(Array.from(countryResponse.headers.keys())).not.toContain('set-cookie')
    expect(countryResponse.headers.get('set-cookie')).toBeNull()

    const assetResponse = await handleRequest(
      cfRequest('https://techvisiondz.com/news', undefined),
      env,
    )
    expect(Array.from(assetResponse.headers.keys())).not.toContain('set-cookie')
  })

  it('ships no client credentials or environment parsing in the worker bundle', () => {
    expect(workerSource).not.toContain('import.meta.env')
    expect(workerSource).not.toContain('VITE_')
    expect(workerSource).not.toContain('supabase')
    expect(workerSource).not.toContain('request.headers.get')
  })
})

describe('cloudflare worker config contract (source)', () => {
  it('runs the worker as the request handler', () => {
    expect(wranglerConfig).toContain('"main": "./src/worker.ts"')
  })

  it('binds the static assets bucket for the SPA passthrough', () => {
    expect(wranglerConfig).toContain('"directory": "./dist/"')
    expect(wranglerConfig).toContain('"binding": "ASSETS"')
    expect(wranglerConfig).toContain('"not_found_handling": "single-page-application"')
  })

  // Broader than the original '/country'-only contract: the Worker must see page
  // navigations to downgrade unknown routes to a real 404. Assets stay
  // asset-first through negative patterns, so they never invoke (or bill) the
  // Worker.
  it('runs the worker for navigations while leaving static assets asset-first', () => {
    expect(wranglerConfig).not.toContain('"run_worker_first": true')
    expect(wranglerConfig).toContain('"/*"')
    expect(wranglerConfig).toContain('"!/assets/*"')
    expect(wranglerConfig).toContain('"!/images/*"')
    expect(wranglerConfig).toContain('"!/_og/*"')
    // Self-hosted fonts are static files too: they must not cost a Worker
    // invocation per request just because they live outside /assets.
    expect(wranglerConfig).toContain('"!/fonts/*"')
  })

  it('mounts no tracking beacon anywhere in the shell', () => {
    // The site-visit beacon and the /country lookup it used were removed in the
    // Phase 9 hardening pass. The Worker keeps serving /country (it reads
    // request.cf.country only and stores nothing), but no page calls it.
    expect(publicLayoutSource).not.toContain('SiteVisitBeacon')
    expect(appSource).not.toContain('SiteVisitBeacon')
  })
})