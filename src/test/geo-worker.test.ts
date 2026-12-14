import { describe, expect, it, vi } from 'vitest'
import worker, {
  buildVisitorGeo,
  handleRequest,
  isKnownAppPath,
  type GeoRequest,
} from '../worker'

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
  const fetchMock = vi.fn(
    async () =>
      new Response('asset', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      }),
  )
  return { env: { ASSETS: { fetch: fetchMock } }, fetchMock }
}

describe('buildVisitorGeo', () => {
  it('reads only document-friendly values from request.cf', () => {
    const geo = buildVisitorGeo({
      country: 'dz',
      city: 'Algiers',
      region: 'Alger',
      latitude: '36.7538234',
      longitude: '3.0587654',
      timezone: 'Africa/Algiers',
      asOrganization: 'provider',
      postalCode: '16000',
    } as unknown as GeoRequest['cf'])

    expect(geo).toEqual({
      country: 'DZ',
      city: 'Algiers',
      region: 'Alger',
      latitude: 36.754,
      longitude: 3.059,
      timezone: 'Africa/Algiers',
    })
  })

  it('rounds coordinates to three decimals', () => {
    expect(buildVisitorGeo({ latitude: '48.856613', longitude: '2.352222' })).toMatchObject({
      latitude: 48.857,
      longitude: 2.352,
    })
  })

  it('nulls every field when request.cf is absent', () => {
    expect(buildVisitorGeo(undefined)).toEqual({
      country: null,
      city: null,
      region: null,
      latitude: null,
      longitude: null,
      timezone: null,
    })
  })

  it('rejects malformed coordinates, timezones and place names', () => {
    const geo = buildVisitorGeo({
      country: 'not-a-code',
      city: '   ',
      region: 'x'.repeat(121),
      latitude: '91',
      longitude: '-181',
      timezone: 'Not A Zone',
    })

    expect(geo).toEqual({
      country: null,
      city: null,
      region: null,
      latitude: null,
      longitude: null,
      timezone: null,
    })
  })

  it('accepts numeric coordinates and UTC', () => {
    expect(
      buildVisitorGeo({ latitude: -33.8688, longitude: 151.2093, timezone: 'UTC' }),
    ).toMatchObject({
      latitude: -33.869,
      longitude: 151.209,
      timezone: 'UTC',
    })
  })
})

describe('GET /geo', () => {
  it('returns a JSON geo document with no cookies and no asset call', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/geo', {
      country: 'FR',
      city: 'Paris',
      region: 'Ile-de-France',
      latitude: '48.8566',
      longitude: '2.3522',
      timezone: 'Europe/Paris',
    })

    const response = await handleRequest(request, env)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/json')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('set-cookie')).toBeNull()
    await expect(response.json()).resolves.toEqual({
      country: 'FR',
      city: 'Paris',
      region: 'Ile-de-France',
      latitude: 48.857,
      longitude: 2.352,
      timezone: 'Europe/Paris',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('never reads a request header on the /geo path', async () => {
    const { env } = makeEnv()
    const headers = new Headers({ 'cf-connecting-ip': '203.0.113.5' })
    Object.defineProperty(headers, 'get', {
      value: vi.fn(headers.get.bind(headers)),
      configurable: true,
    })
    const request = cfRequest('https://techvisiondz.com/geo', { country: 'DZ' }, {
      headers,
    })
    const getSpy = vi.mocked(headers.get as unknown as ReturnType<typeof vi.fn>)
    getSpy.mockClear()

    await handleRequest(request, env)

    expect(getSpy).not.toHaveBeenCalled()
  })

  it('forwards non-GET requests for /geo to the assets pipeline', async () => {
    const { env, fetchMock } = makeEnv()
    const request = cfRequest('https://techvisiondz.com/geo', undefined, {
      method: 'POST',
    })

    await handleRequest(request, env)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('exposes a fetch handler on the default worker export', () => {
    expect(typeof worker.fetch).toBe('function')
  })
})

describe('/prayer-times routing', () => {
  it('is a known application route so the worker does not return a soft 404', () => {
    expect(isKnownAppPath('/prayer-times')).toBe(true)
    expect(isKnownAppPath('/prayer-times/')).toBe(true)
  })
})
