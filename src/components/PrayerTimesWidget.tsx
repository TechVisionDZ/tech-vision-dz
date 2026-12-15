import { useEffect, useMemo, useState } from 'react'
import { Container } from './Container'
import { getVisitorGeo } from '../lib/geo'
import {
  addDays,
  buildPrayerEntries,
  findNextPrayer,
  formatCountdown,
  getDatePartsInTimeZone,
  loadPrayerTimes,
  PrayerTimesError,
  roundCoordinate,
  zonedTimeToUtc,
  type DateParts,
  type PrayerTiming,
} from '../lib/prayer-times'
import { countryDisplayName } from '../lib/prayer-locations'
import { getPrayerStrings } from '../lib/prayer-i18n'
import type { PrayerLanguage } from '../lib/prayer-locations'

interface PrayerWidgetCopy {
  title: string
  detecting: string
  unavailable: string
  retry: string
  locationNote: string
  next: string
  remaining: string
  tomorrow: string
  source: string
}

const COPY: Record<PrayerLanguage, PrayerWidgetCopy> = {
  ar: {
    title: 'مواقيت الصلاة',
    detecting: 'جارٍ تحديد موقعك لعرض مواقيت دقيقة…',
    unavailable: 'تعذّر تحديد موقعك حالياً. فعّل الموقع أو حاول لاحقاً.',
    retry: 'إعادة المحاولة',
    locationNote: 'نستخدم موقعك التقريبي فقط لحساب مواقيت دقيقة لمنطقتك.',
    next: 'الصلاة القادمة',
    remaining: 'الوقت المتبقي',
    tomorrow: 'غداً',
    source: 'حساب فلكي عبر AlAdhan',
  },
  en: {
    title: 'Prayer Times',
    detecting: 'Detecting your location for accurate times…',
    unavailable: 'We could not determine your location right now. Enable location or try again later.',
    retry: 'Try again',
    locationNote: 'We use your approximate location only to calculate accurate local prayer times.',
    next: 'Next prayer',
    remaining: 'Time remaining',
    tomorrow: 'Tomorrow',
    source: 'Astronomical calculation via AlAdhan',
  },
  fr: {
    title: 'Heures de prière',
    detecting: 'Détection de votre position pour des horaires précis…',
    unavailable: "Impossible de déterminer votre position pour le moment. Activez la localisation ou réessayez.",
    retry: 'Réessayer',
    locationNote: 'Nous utilisons votre position approximative uniquement pour calculer des horaires précis.',
    next: 'Prochaine prière',
    remaining: 'Temps restant',
    tomorrow: 'Demain',
    source: 'Calcul astronomique via AlAdhan',
  },
  ru: {
    title: 'Время молитв',
    detecting: 'Определяем ваше местоположение для точного времени…',
    unavailable: 'Не удалось определить местоположение. Включите геолокацию или попробуйте позже.',
    retry: 'Повторить',
    locationNote: 'Мы используем только приблизительное местоположение для точного расчёта времени молитв.',
    next: 'Следующая молитва',
    remaining: 'Осталось',
    tomorrow: 'Завтра',
    source: 'Астрономический расчёт через AlAdhan',
  },
}

const INTL_LOCALE: Record<PrayerLanguage, string> = {
  ar: 'ar-DZ',
  en: 'en-GB',
  fr: 'fr-FR',
  ru: 'ru-RU',
}

type Status =
  | { kind: 'loading' }
  | {
      kind: 'ready'
      entries: PrayerTiming[]
      dateParts: DateParts
      timeZone: string
      label: string
      tomorrowFajr: Date | null
    }
  | { kind: 'error'; message: string }

interface ResolvedLocation {
  latitude: number
  longitude: number
  timeZone: string
  label: string
}

function toPrayerLanguage(lang: string): PrayerLanguage {
  if (lang === 'en' || lang === 'fr' || lang === 'ru') return lang
  return 'ar'
}

function getBrowserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

function requestBrowserLocation(): Promise<{ latitude: number; longitude: number } | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null)
  return new Promise((resolve) => {
    let settled = false
    const finish = (value: { latitude: number; longitude: number } | null) => {
      if (settled) return
      settled = true
      resolve(value)
    }
    const timer = setTimeout(() => finish(null), 9_000)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timer)
        finish({
          latitude: roundCoordinate(position.coords.latitude),
          longitude: roundCoordinate(position.coords.longitude),
        })
      },
      () => {
        clearTimeout(timer)
        finish(null)
      },
      { timeout: 8_000, maximumAge: 300_000, enableHighAccuracy: false },
    )
  })
}

async function resolveLocation(language: PrayerLanguage): Promise<ResolvedLocation | null> {
  const browser = await requestBrowserLocation()
  if (browser) {
    return {
      ...browser,
      timeZone: getBrowserTimeZone(),
      label: '',
    }
  }

  const geo = await getVisitorGeo()
  if (geo.latitude != null && geo.longitude != null && geo.timezone) {
    const country = countryDisplayName(geo.country, language)
    return {
      latitude: geo.latitude,
      longitude: geo.longitude,
      timeZone: geo.timezone,
      label: [geo.city, country].filter(Boolean).join('، '),
    }
  }
  return null
}

export function PrayerTimesWidget({ lang }: { lang: string }) {
  const language = toPrayerLanguage(lang)
  const copy = COPY[language]
  const strings = getPrayerStrings(language)
  const direction = language === 'ar' ? 'rtl' : 'ltr'
  const [now, setNow] = useState(() => new Date())
  const [attempt, setAttempt] = useState(0)
  const [location, setLocation] = useState<ResolvedLocation | null>(null)
  const [dateParts, setDateParts] = useState<DateParts | null>(null)
  const [status, setStatus] = useState<Status>({ kind: 'loading' })

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1_000)
    return () => clearInterval(id)
  }, [])

  function retry() {
    setStatus({ kind: 'loading' })
    setLocation(null)
    setDateParts(null)
    setAttempt((value) => value + 1)
  }

  useEffect(() => {
    let active = true

    void (async () => {
      const resolved = await resolveLocation(language)
      if (!active) return
      if (!resolved) {
        setStatus({ kind: 'error', message: copy.unavailable })
        return
      }
      setLocation(resolved)
      setDateParts(getDatePartsInTimeZone(new Date(), resolved.timeZone))
    })()

    return () => {
      active = false
    }
  }, [language, attempt, copy.unavailable])

  useEffect(() => {
    if (!location || !dateParts) return
    let active = true
    const controller = new AbortController()

    void (async () => {
      setStatus({ kind: 'loading' })
      try {
        const { payload } = await loadPrayerTimes({
          latitude: location.latitude,
          longitude: location.longitude,
          timeZone: location.timeZone,
          date: dateParts,
          method: 'MWL',
          school: 'standard',
          signal: controller.signal,
        })
        if (!active) return

        const entries = buildPrayerEntries(payload.timings, dateParts, payload.timeZone)
        let tomorrowFajr: Date | null = null
        const isha = entries[entries.length - 1]
        if (isha && Date.now() >= isha.at.getTime()) {
          const nextDate = addDays(dateParts, 1)
          try {
            const next = await loadPrayerTimes({
              latitude: location.latitude,
              longitude: location.longitude,
              timeZone: location.timeZone,
              date: nextDate,
              method: 'MWL',
              school: 'standard',
              signal: controller.signal,
            })
            if (!active) return
            tomorrowFajr =
              buildPrayerEntries(next.payload.timings, nextDate, next.payload.timeZone)[0]?.at ?? null
          } catch {
            tomorrowFajr = null
          }
        }
        if (!active) return
        setStatus({
          kind: 'ready',
          entries,
          dateParts,
          timeZone: payload.timeZone,
          label: location.label,
          tomorrowFajr,
        })
      } catch (error) {
        if (!active) return
        if (error instanceof PrayerTimesError && error.kind === 'aborted') return
        setStatus({ kind: 'error', message: copy.unavailable })
      }
    })()

    return () => {
      active = false
      controller.abort()
    }
  }, [location, dateParts, copy.unavailable])

  useEffect(() => {
    if (!location || !dateParts) return
    const nextDate = addDays(dateParts, 1)
    const midnight = zonedTimeToUtc(
      { ...nextDate, hour: 0, minute: 0 },
      location.timeZone,
    )
    const delay = Math.max(1_000, midnight.getTime() - Date.now() + 1_000)
    const id = setTimeout(() => {
      setDateParts(getDatePartsInTimeZone(new Date(), location.timeZone))
    }, delay)
    return () => clearTimeout(id)
  }, [location, dateParts])

  const nextPrayer = useMemo(() => {
    if (status.kind !== 'ready') return null
    return findNextPrayer(status.entries, status.tomorrowFajr, now)
  }, [status, now])

  const isTomorrowPrayer =
    status.kind === 'ready' &&
    nextPrayer?.key === 'fajr' &&
    (status.entries[status.entries.length - 1]?.at.getTime() ?? 0) <= now.getTime()

  const formattedDate = useMemo(
    () =>
      status.kind === 'ready'
        ? new Intl.DateTimeFormat(INTL_LOCALE[language], {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            timeZone: status.timeZone,
          }).format(now)
        : '',
    [status, language, now],
  )

  return (
    <section className="page-section prayer-home" aria-labelledby="prayer-home-title" lang={language} dir={direction}>
      <Container>
        <div className="prayer-home__card">
          <div className="prayer-home__head">
            <div>
              <span className="section-eyebrow">{copy.title}</span>
              <h2 id="prayer-home-title" className="prayer-home__title">{copy.title}</h2>
              <p className="prayer-home__note">{copy.locationNote}</p>
            </div>
            {status.kind === 'ready' && (
              <div className="prayer-home__meta">
                {status.label ? <span className="prayer-home__place">{status.label}</span> : null}
                <span className="prayer-home__date">{formattedDate}</span>
                <span className="prayer-home__tz">{status.timeZone}</span>
              </div>
            )}
          </div>

          {status.kind === 'loading' && (
            <p className="prayer-home__status" role="status" aria-busy="true">{copy.detecting}</p>
          )}

          {status.kind === 'error' && (
            <div className="prayer-home__status prayer-home__status--error" role="alert">
              <p>{status.message}</p>
              <button type="button" className="button button--secondary" onClick={retry}>
                {copy.retry}
              </button>
            </div>
          )}

          {status.kind === 'ready' && (
            <>
              {nextPrayer && (
                <div className="prayer-home__next" aria-live="off">
                  <div className="prayer-home__next-main">
                    <span className="prayer-home__next-label">{copy.next}</span>
                    <span className="prayer-home__next-name">
                      {isTomorrowPrayer ? `${copy.tomorrow} · ` : ''}
                      {strings.prayers[nextPrayer.key]}
                    </span>
                  </div>
                  <div className="prayer-home__next-time">
                    <span className="prayer-home__next-clock">
                      {nextPrayer.at.toLocaleTimeString(INTL_LOCALE[language], {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: status.timeZone,
                      })}
                    </span>
                    <span className="prayer-home__countdown">
                      <span className="prayer-home__countdown-label">{copy.remaining}</span>
                      <span role="timer" aria-live="off">{formatCountdown(nextPrayer.at.getTime() - now.getTime())}</span>
                    </span>
                  </div>
                </div>
              )}

              <ul className="prayer-home__grid">
                {status.entries.map((entry) => {
                  const isNext = nextPrayer?.key === entry.key
                  return (
                    <li key={entry.key} className={`prayer-home__item${isNext ? ' is-next' : ''}`}>
                      <span className="prayer-home__item-name">{strings.prayers[entry.key]}</span>
                      <time className="prayer-home__item-time" dateTime={entry.at.toISOString()}>{entry.time}</time>
                    </li>
                  )
                })}
              </ul>
              <p className="prayer-home__source">{copy.source}</p>
            </>
          )}
        </div>
      </Container>
    </section>
  )
}
