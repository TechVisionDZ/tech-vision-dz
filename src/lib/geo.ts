// Country / city / coordinate oracle.
//
// `/geo` is served by the Cloudflare Worker from request.cf only. It never
// reads headers, never sets cookies and never stores anything. If the lookup
// fails the caller simply falls back to manual selection; this function never
// throws.

export interface VisitorGeo {
  country: string | null
  city: string | null
  region: string | null
  latitude: number | null
  longitude: number | null
  timezone: string | null
}

const EMPTY_GEO: VisitorGeo = {
  country: null,
  city: null,
  region: null,
  latitude: null,
  longitude: null,
  timezone: null,
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== ''
    ? value.trim()
    : null
}

function asCoordinate(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    ? value
    : null
}

export function normalizeVisitorGeo(value: unknown): VisitorGeo {
  if (typeof value !== 'object' || value === null) {
    return EMPTY_GEO
  }
  const source = value as Record<string, unknown>
  const country = asString(source.country)
  return {
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
    city: asString(source.city),
    region: asString(source.region),
    latitude: asCoordinate(source.latitude, -90, 90),
    longitude: asCoordinate(source.longitude, -180, 180),
    timezone: asString(source.timezone),
  }
}

export async function getVisitorGeo(): Promise<VisitorGeo> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4_000)
  try {
    const response = await fetch('/geo', {
      credentials: 'same-origin',
      signal: controller.signal,
    })
    if (!response.ok) {
      return EMPTY_GEO
    }
    return normalizeVisitorGeo(await response.json())
  } catch {
    return EMPTY_GEO
  } finally {
    clearTimeout(timer)
  }
}
