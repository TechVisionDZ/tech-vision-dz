export const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type PrayerKey = (typeof PRAYER_KEYS)[number]

export const PRAYER_LOCATION = {
  city: 'Blida',
  cityAr: 'البليدة',
  country: 'Algeria',
  latitude: 36.4704,
  longitude: 2.8277,
  timeZone: 'Africa/Algiers',
} as const

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
}

export interface PrayerTimesData {
  dateKey: string
  timings: Record<PrayerKey, string>
}

const CACHE_KEY = 'techvision:prayer-times:v2'
const ALADHAN_TIMINGS_URL = 'https://api.aladhan.com/v1/timings'
const ALADHAN_METHOD = '19'

interface AladhanTimings {
  Fajr: string
  Dhuhr: string
  Asr: string
  Maghrib: string
  Isha: string
}

interface AladhanResponse {
  code: number
  status: string
  data: {
    timings: AladhanTimings
  }
}

function partsFor(date: Date, locale: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: PRAYER_LOCATION.timeZone,
  }).formatToParts(date)
}

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((p) => p.type === type)?.value ?? ''
}

export function todayKey(date = new Date()): string {
  const parts = partsFor(date, 'en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return `${part(parts, 'year')}-${part(parts, 'month')}-${part(parts, 'day')}`
}

export function nowTimeKey(date = new Date()): string {
  const parts = partsFor(date, 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  return `${part(parts, 'hour')}:${part(parts, 'minute')}`
}

export function nowDateLabel(date = new Date()): string {
  return new Intl.DateTimeFormat('ar-DZ', {
    timeZone: PRAYER_LOCATION.timeZone,
    numberingSystem: 'latn',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function nowTimeLabel(date = new Date()): string {
  return new Intl.DateTimeFormat('ar-DZ', {
    timeZone: PRAYER_LOCATION.timeZone,
    numberingSystem: 'latn',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}

export async function fetchPrayerTimes(dateKey: string): Promise<PrayerTimesData> {
  const [year, month, day] = dateKey.split('-')
  const params = new URLSearchParams({
    latitude: String(PRAYER_LOCATION.latitude),
    longitude: String(PRAYER_LOCATION.longitude),
    method: ALADHAN_METHOD,
    school: '0',
    timezonestring: PRAYER_LOCATION.timeZone,
  })
  const url = `${ALADHAN_TIMINGS_URL}/${day}-${month}-${year}?${params.toString()}`
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`prayer times request failed with status ${response.status}`)
  }
  const payload = (await response.json()) as AladhanResponse
  const timings = payload.data?.timings
  if (!timings?.Fajr || !timings?.Dhuhr || !timings?.Asr || !timings?.Maghrib || !timings?.Isha) {
    throw new Error('prayer times response is missing timings')
  }
  return {
    dateKey,
    timings: {
      fajr: timings.Fajr,
      dhuhr: timings.Dhuhr,
      asr: timings.Asr,
      maghrib: timings.Maghrib,
      isha: timings.Isha,
    },
  }
}

export function readCachedPrayerTimes(): PrayerTimesData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PrayerTimesData
    if (parsed.dateKey !== todayKey()) return null
    if (!parsed.timings) return null
    if (PRAYER_KEYS.some((key) => typeof parsed.timings[key] !== 'string')) return null
    return parsed
  } catch {
    return null
  }
}

export function writeCachedPrayerTimes(data: PrayerTimesData): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch {
    // ignore storage failures (private mode, quota, etc.)
  }
}

export function getNextPrayer(timings: Record<PrayerKey, string>, date = new Date()): PrayerKey | null {
  const current = nowTimeKey(date)
  for (const key of PRAYER_KEYS) {
    if (timings[key] > current) return key
  }
  return null
}