// Prayer-time calculation data layer.
//
// Times come from the AlAdhan calculation API (https://aladhan.com), a public,
// key-less service that implements the standard astronomical methods. Nothing
// here is hardcoded: the request carries coordinates, date, method and Asr
// convention, and the response is validated before use. Every coordinate path
// (browser GPS, Cloudflare IP lookup or a curated city) is rounded to the same
// precision before the request is built, so the cache key and the outgoing
// request always describe the same point.
//
// All instants are derived with Intl, so daylight-saving transitions are
// handled by the browser's timezone database rather than by fixed offsets.

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

export const PRAYER_KEYS: PrayerKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
]

export type CalculationMethod =
  | 'MWL'
  | 'ISNA'
  | 'Egyptian'
  | 'UmmAlQura'
  | 'Karachi'

export const CALCULATION_METHOD_IDS: Record<CalculationMethod, number> = {
  MWL: 3,
  ISNA: 2,
  Egyptian: 5,
  UmmAlQura: 4,
  Karachi: 1,
}

export type AsrSchool = 'standard' | 'hanafi'

export const ASR_SCHOOL_IDS: Record<AsrSchool, number> = {
  standard: 0,
  hanafi: 1,
}

export interface DateParts {
  year: number
  month: number
  day: number
}

export interface PrayerTiming {
  key: PrayerKey
  /** Wall-clock time in the target timezone, `HH:MM`. */
  time: string
  /** Absolute instant of that wall-clock time. */
  at: Date
}

export interface Timings {
  fajr: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
}

export interface PrayerTimesPayload {
  timings: Timings
  timeZone: string
}

export type PrayerTimesErrorKind =
  | 'timeout'
  | 'aborted'
  | 'network'
  | 'http'
  | 'malformed'

export class PrayerTimesError extends Error {
  readonly kind: PrayerTimesErrorKind

  constructor(kind: PrayerTimesErrorKind) {
    super(kind)
    this.name = 'PrayerTimesError'
    this.kind = kind
  }
}

// Three decimals is roughly 110 m, which is what the prayer-times privacy note
// tells users. It is also enough precision for an astronomical calculation, so
// the same rounded values are used for the cache key and the API request.
export const COORDINATE_PRECISION = 3

export function roundCoordinate(value: number): number {
  if (!Number.isFinite(value)) {
    return value
  }
  const factor = 10 ** COORDINATE_PRECISION
  return Math.round(value * factor) / factor
}

function formatCoordinate(value: number): string {
  return roundCoordinate(value).toFixed(COORDINATE_PRECISION)
}

const TIME_PATTERN = /^(\d{1,2}):(\d{2})/

function normalizeTime(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const match = TIME_PATTERN.exec(value.trim())
  if (!match) {
    return null
  }
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) {
    return null
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function parseAladhanTimings(payload: unknown): PrayerTimesPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new PrayerTimesError('malformed')
  }
  const data = (payload as { data?: unknown }).data
  if (typeof data !== 'object' || data === null) {
    throw new PrayerTimesError('malformed')
  }
  const rawTimings = (data as { timings?: unknown }).timings
  if (typeof rawTimings !== 'object' || rawTimings === null) {
    throw new PrayerTimesError('malformed')
  }
  const timings = rawTimings as Record<string, unknown>
  const normalized: Partial<Timings> = {}
  const mapping: Array<[PrayerKey, string]> = [
    ['fajr', 'Fajr'],
    ['dhuhr', 'Dhuhr'],
    ['asr', 'Asr'],
    ['maghrib', 'Maghrib'],
    ['isha', 'Isha'],
  ]
  for (const [key, aladhanKey] of mapping) {
    const value = normalizeTime(timings[aladhanKey])
    if (!value) {
      throw new PrayerTimesError('malformed')
    }
    normalized[key] = value
  }
  const meta = (data as { meta?: unknown }).meta
  const rawTimeZone =
    typeof meta === 'object' && meta !== null
      ? (meta as { timezone?: unknown }).timezone
      : null
  const timeZone =
    typeof rawTimeZone === 'string' && rawTimeZone.trim() !== ''
      ? rawTimeZone.trim()
      : 'UTC'
  return { timings: normalized as Timings, timeZone }
}

export function getDatePartsInTimeZone(
  date: Date,
  timeZone: string,
): DateParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  let year = 0
  let month = 0
  let day = 0
  for (const part of parts) {
    if (part.type === 'year') year = Number(part.value)
    if (part.type === 'month') month = Number(part.value)
    if (part.type === 'day') day = Number(part.value)
  }
  return { year, month, day }
}

function timeZoneOffsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant)
  const map: Record<string, number> = {}
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value)
    }
  }
  const asUtc = Date.UTC(
    map.year ?? 1970,
    (map.month ?? 1) - 1,
    map.day ?? 1,
    map.hour ?? 0,
    map.minute ?? 0,
    map.second ?? 0,
  )
  return asUtc - instant.getTime()
}

export interface ZonedDateTimeParts extends DateParts {
  hour: number
  minute: number
}

export function zonedTimeToUtc(
  parts: ZonedDateTimeParts,
  timeZone: string,
): Date {
  const naiveUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  )
  const firstOffset = timeZoneOffsetMs(new Date(naiveUtc), timeZone)
  let instant = naiveUtc - firstOffset
  const secondOffset = timeZoneOffsetMs(new Date(instant), timeZone)
  if (secondOffset !== firstOffset) {
    instant = naiveUtc - secondOffset
  }
  return new Date(instant)
}

export function addDays(parts: DateParts, days: number): DateParts {
  const base = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days))
  return {
    year: base.getUTCFullYear(),
    month: base.getUTCMonth() + 1,
    day: base.getUTCDate(),
  }
}

export function formatApiDate(parts: DateParts): string {
  return `${String(parts.day).padStart(2, '0')}-${String(parts.month).padStart(2, '0')}-${parts.year}`
}

export function buildPrayerEntries(
  timings: Timings,
  dateParts: DateParts,
  timeZone: string,
): PrayerTiming[] {
  return PRAYER_KEYS.map((key) => {
    const [hour, minute] = timings[key].split(':').map(Number)
    return {
      key,
      time: timings[key],
      at: zonedTimeToUtc({ ...dateParts, hour, minute }, timeZone),
    }
  })
}

const NEXT_FALLBACK_KEY: PrayerKey = 'fajr'

export function findNextPrayer(
  entries: PrayerTiming[],
  tomorrowFajr: Date | null,
  now: Date,
): { key: PrayerKey; at: Date } | null {
  for (const entry of entries) {
    if (entry.at.getTime() > now.getTime()) {
      return { key: entry.key, at: entry.at }
    }
  }
  if (tomorrowFajr && tomorrowFajr.getTime() > now.getTime()) {
    return { key: NEXT_FALLBACK_KEY, at: tomorrowFajr }
  }
  return null
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
}

export interface FetchPrayerTimesInput {
  latitude: number
  longitude: number
  timeZone: string
  date: DateParts
  method: CalculationMethod
  school: AsrSchool
  signal?: AbortSignal
  timeoutMs?: number
}

export async function fetchPrayerTimes(
  input: FetchPrayerTimesInput,
): Promise<PrayerTimesPayload> {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, input.timeoutMs ?? 10_000)
  const onExternalAbort = () => controller.abort()
  input.signal?.addEventListener('abort', onExternalAbort)

  const params = new URLSearchParams({
    latitude: formatCoordinate(input.latitude),
    longitude: formatCoordinate(input.longitude),
    method: String(CALCULATION_METHOD_IDS[input.method]),
    school: String(ASR_SCHOOL_IDS[input.school]),
    timezonestring: input.timeZone,
  })
  const url = `https://api.aladhan.com/v1/timings/${formatApiDate(input.date)}?${params.toString()}`

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
    })
    if (!response.ok) {
      throw new PrayerTimesError('http')
    }
    const json = (await response.json()) as unknown
    return parseAladhanTimings(json)
  } catch (error) {
    if (error instanceof PrayerTimesError) {
      throw error
    }
    if (controller.signal.aborted) {
      throw new PrayerTimesError(
        timedOut && !input.signal?.aborted ? 'timeout' : 'aborted',
      )
    }
    throw new PrayerTimesError('network')
  } finally {
    clearTimeout(timer)
    input.signal?.removeEventListener('abort', onExternalAbort)
  }
}

interface CachedPrayerTimes {
  timings: Timings
  timeZone: string
  fetchedAt: number
}

const CACHE_PREFIX = 'prayer-times:v1'
const CACHE_TTL_MS = 12 * 60 * 60 * 1000
const memoryCache = new Map<string, CachedPrayerTimes>()

function safeStorage(): Storage | null {
  try {
    for (const candidate of [globalThis.sessionStorage, globalThis.localStorage]) {
      if (candidate) {
        const probe = `${CACHE_PREFIX}:probe`
        candidate.setItem(probe, '1')
        candidate.removeItem(probe)
        return candidate
      }
    }
  } catch {
    // Storage can be denied entirely (privacy mode, sandboxed frame).
  }
  return null
}

export function prayerCacheKey(
  latitude: number,
  longitude: number,
  date: DateParts,
  timeZone: string,
  method: CalculationMethod,
  school: AsrSchool,
): string {
  return [
    CACHE_PREFIX,
    formatCoordinate(latitude),
    formatCoordinate(longitude),
    formatApiDate(date),
    timeZone,
    method,
    school,
  ].join(':')
}

export function readCachedPrayerTimes(key: string): CachedPrayerTimes | null {
  const memory = memoryCache.get(key)
  if (memory && Date.now() - memory.fetchedAt < CACHE_TTL_MS) {
    return memory
  }
  const storage = safeStorage()
  if (!storage) {
    return null
  }
  try {
    const raw = storage.getItem(key)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as CachedPrayerTimes
    if (
      typeof parsed?.fetchedAt !== 'number' ||
      Date.now() - parsed.fetchedAt >= CACHE_TTL_MS
    ) {
      storage.removeItem(key)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function writeCachedPrayerTimes(
  key: string,
  value: CachedPrayerTimes,
): void {
  memoryCache.set(key, value)
  const storage = safeStorage()
  if (!storage) {
    return
  }
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Quota exceeded: the in-memory copy still serves this session.
  }
}

export type LoadPrayerTimesInput = FetchPrayerTimesInput

export interface LoadPrayerTimesResult {
  payload: PrayerTimesPayload
  fromCache: boolean
}

export async function loadPrayerTimes(
  input: LoadPrayerTimesInput,
): Promise<LoadPrayerTimesResult> {
  // Normalise once so the cache key and the request that fills it are built
  // from identical rounded coordinates, whatever path produced the input.
  const latitude = roundCoordinate(input.latitude)
  const longitude = roundCoordinate(input.longitude)
  const key = prayerCacheKey(
    latitude,
    longitude,
    input.date,
    input.timeZone,
    input.method,
    input.school,
  )
  const cached = readCachedPrayerTimes(key)
  if (cached) {
    return {
      payload: { timings: cached.timings, timeZone: cached.timeZone },
      fromCache: true,
    }
  }
  const payload = await fetchPrayerTimes({ ...input, latitude, longitude })
  writeCachedPrayerTimes(key, {
    timings: payload.timings,
    timeZone: payload.timeZone,
    fetchedAt: Date.now(),
  })
  return { payload, fromCache: false }
}
