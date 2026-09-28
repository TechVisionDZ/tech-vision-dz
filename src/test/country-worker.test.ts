import { describe, expect, it, vi } from 'vitest'
import worker, { handleCountryRequest, normalizeCountryCode } from '../worker'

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
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = input instanceof Request ? new URL(input.url) : new URL(input)
    return new Response(`asset:${url.pathname}`, {
      status: 200,
      headers: { 'content-type': 'text/html' },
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

    const response = await handleCountryRequest(request, env)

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

    const response = await handleCountryRequest(request, env)

    await expect(response.json()).resolves.toEqual({ country: 'DZ' })
  })

  it('responds with a null country when request.cf is absent', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/country', undefined)

    const response = await handleCountryRequest(request, env)

    await expect(response.json()).resolves.toEqual({ country: null })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('responds with a null country when the code is not exactly two letters', async () => {
    for (const country of [null, 42, 'DZA', 'dz1', 'not-a-country']) {
      const { env } = makeEnv()
      const request = cfRequest('https://techvisiondz.com/country', { country })

      const response = await handleCountryRequest(request, env)

      await expect(response.json()).resolves.toEqual({ country: null })
    }
  })

  it('serializes only the country property and nothing else', async () => {
    const { env } = makeEnv()
    const request = cfRequest(
      'https://techvisiondz.com/country',
      { country: 'FR', region: 'NA', metroCode: 999, asOrganization: 'x' },
    )

    const response = await handleCountryRequest(request, env)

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
    '/country/',
  ])('forwards GET %s', async (pathname) => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest(`https://techvisiondz.com${pathname}`, undefined)

    const response = await handleCountryRequest(request, env)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(request)
    expect(response.headers.get('content-type')).toBe('text/html')
    await expect(response.text()).resolves.toBe(`asset:${pathname}`)
  })

  it('forwards non-GET requests for /country (the oracle is strictly GET)', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/country', undefined, {
      method: 'POST',
    })

    const response = await handleCountryRequest(request, env)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(response.headers.get('content-type')).toBe('text/html')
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

    await handleCountryRequest(request, env)

    expect(getSpy).not.toHaveBeenCalled()
  })

  it('sets no cookie header on any response path', async () => {
    const { env } = makeEnv()
    const countryResponse = await handleCountryRequest(
      cfRequest('https://techvisiondz.com/country', { country: 'DZ' }),
      env,
    )
    expect(Array.from(countryResponse.headers.keys())).not.toContain('set-cookie')
    expect(countryResponse.headers.get('set-cookie')).toBeNull()

    const assetResponse = await handleCountryRequest(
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

  it('invokes the worker only for /country, not for every navigation', () => {
    expect(wranglerConfig).toContain('"run_worker_first": ["/country"]')
    expect(wranglerConfig).not.toContain('"run_worker_first": true')
  })

  it('mounts the site-visit beacon only inside the public layout', () => {
    expect(publicLayoutSource).toContain('SiteVisitBeacon')
    expect(appSource).not.toContain('SiteVisitBeacon')
  })
})