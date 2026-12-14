import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Container } from '../components/Container'
import { PageLanguageNav } from '../components/PageLanguageNav'
import { getVisitorGeo, type VisitorGeo } from '../lib/geo'
import { legalAlternates, resolveLegalLanguage } from '../lib/legal'
import {
  buildPrayerEntries,
  formatCountdown,
  findNextPrayer,
  getDatePartsInTimeZone,
  addDays,
  loadPrayerTimes,
  PrayerTimesError,
  roundCoordinate,
  type AsrSchool,
  type CalculationMethod,
  type PrayerTiming,
} from '../lib/prayer-times'
import {
  cityName,
  countryDisplayName,
  findCityByCountry,
  findCityById,
  PRAYER_CITIES,
  type PrayerLanguage,
} from '../lib/prayer-locations'
import { getPrayerStrings } from '../lib/prayer-i18n'
import { usePageMeta } from '../lib/usePageMeta'

type LocationChoice = string

type LoadState =
  | { status: 'idle' }
  | { status: 'loading'; key: string }
  | {
      status: 'ready'
      key: string
      entries: PrayerTiming[]
      timeZone: string
      tomorrowFajr: Date | null
    }
  | { status: 'error'; key: string; kind: string }

interface TargetLocation {
  latitude: number
  longitude: number
  timeZone: string
  cityLabel: string | null
  countryCode: string | null
  detected: boolean
}

interface Preferences {
  method: CalculationMethod
  school: AsrSchool
  location: LocationChoice
}

const PREFERENCES_KEY = 'prayer-times:prefs:v1'
const METHODS: CalculationMethod[] = [
  'MWL',
  'ISNA',
  'Egyptian',
  'UmmAlQura',
  'Karachi',
]
const SCHOOLS: AsrSchool[] = ['standard', 'hanafi']

const INTL_LOCALE: Record<PrayerLanguage, string> = {
  ar: 'ar-DZ',
  en: 'en-GB',
  fr: 'fr-FR',
  ru: 'ru-RU',
}

function isMethod(value: unknown): value is CalculationMethod {
  return typeof value === 'string' && (METHODS as string[]).includes(value)
}

function isSchool(value: unknown): value is AsrSchool {
  return value === 'standard' || value === 'hanafi'
}

function readPreferences(): Partial<Preferences> {
  try {
    const raw = globalThis.localStorage?.getItem(PREFERENCES_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Partial<Preferences>
    return {
      method: isMethod(parsed.method) ? parsed.method : undefined,
      school: isSchool(parsed.school) ? parsed.school : undefined,
      location:
        typeof parsed.location === 'string' &&
        (parsed.location === 'auto' ||
          parsed.location === 'gps' ||
          Boolean(findCityById(parsed.location)))
          ? parsed.location
          : undefined,
    }
  } catch {
    return {}
  }
}

function writePreferences(preferences: Preferences): void {
  try {
    globalThis.localStorage?.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
  } catch {
    // Preferences are a convenience; the page works without storage.
  }
}

export function PrayerTimesPage() {
  const [searchParams] = useSearchParams()
  const language = resolveLegalLanguage(searchParams.get('lang'))
  const copy = getPrayerStrings(language)
  const direction = language === 'ar' ? 'rtl' : 'ltr'

  const initialPreferences = useMemo(() => readPreferences(), [])
  const [method, setMethod] = useState<CalculationMethod>(
    initialPreferences.method ?? 'MWL',
  )
  const [school, setSchool] = useState<AsrSchool>(
    initialPreferences.school ?? 'standard',
  )
  const [locationChoice, setLocationChoice] = useState<LocationChoice>(
    initialPreferences.location ?? 'auto',
  )

  const [geo, setGeo] = useState<VisitorGeo | null>(null)
  const [geoDone, setGeoDone] = useState(false)
  const [gpsCoords, setGpsCoords] = useState<{
    latitude: number
    longitude: number
    timeZone: string
  } | null>(null)
  const [gpsPending, setGpsPending] = useState(false)
  const [gpsMessage, setGpsMessage] = useState<string | null>(null)

  const [now, setNow] = useState(() => new Date())
  const [reloadToken, setReloadToken] = useState(0)
  const [state, setState] = useState<LoadState>({ status: 'idle' })

  usePageMeta({
    title: copy.title,
    description: copy.subtitle,
    canonicalPath: '/prayer-times',
    languageCode: language,
    alternates: legalAlternates('/prayer-times'),
  })

  useEffect(() => {
    let active = true
    void getVisitorGeo().then((value) => {
      if (active) {
        setGeo(value)
        setGeoDone(true)
      }
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    writePreferences({ method, school, location: locationChoice })
  }, [method, school, locationChoice])

  const manualCity = findCityById(locationChoice)

  const target = useMemo<TargetLocation | null>(() => {
    if (manualCity) {
      return {
        latitude: manualCity.latitude,
        longitude: manualCity.longitude,
        timeZone: manualCity.timeZone,
        cityLabel: cityName(manualCity, language),
        countryCode: manualCity.countryCode,
        detected: false,
      }
    }
    if (locationChoice === 'gps' && gpsCoords) {
      return {
        latitude: gpsCoords.latitude,
        longitude: gpsCoords.longitude,
        timeZone: gpsCoords.timeZone,
        cityLabel: null,
        countryCode: null,
        detected: true,
      }
    }
    if (geo?.latitude != null && geo.longitude != null && geo.timezone) {
      return {
        latitude: geo.latitude,
        longitude: geo.longitude,
        timeZone: geo.timezone,
        cityLabel: geo.city,
        countryCode: geo.country,
        detected: true,
      }
    }
    const countryCity = findCityByCountry(geo?.country ?? null)
    if (countryCity) {
      return {
        latitude: countryCity.latitude,
        longitude: countryCity.longitude,
        timeZone: countryCity.timeZone,
        cityLabel: cityName(countryCity, language),
        countryCode: countryCity.countryCode,
        detected: true,
      }
    }
    return null
  }, [manualCity, locationChoice, gpsCoords, geo, language])

  const todayParts = target
    ? getDatePartsInTimeZone(now, target.timeZone)
    : null
  const todayKey = todayParts
    ? `${todayParts.year}-${todayParts.month}-${todayParts.day}`
    : ''

  const requestKey = target
    ? [
        target.latitude.toFixed(3),
        target.longitude.toFixed(3),
        target.timeZone,
        todayKey,
        method,
        school,
        reloadToken,
      ].join('|')
    : ''

  // The visible state is derived, so switching city or method never paints the
  // previous location's timings while the next request is in flight.
  const viewState: LoadState = !target
    ? { status: 'idle' }
    : state.status !== 'idle' && state.key === requestKey
      ? state
      : { status: 'loading', key: requestKey }

  useEffect(() => {
    if (!target) return
    const controller = new AbortController()
    let active = true

    const run = async () => {
      const dateParts = getDatePartsInTimeZone(new Date(), target.timeZone)
      try {
        const { payload } = await loadPrayerTimes({
          latitude: target.latitude,
          longitude: target.longitude,
          timeZone: target.timeZone,
          date: dateParts,
          method,
          school,
          signal: controller.signal,
        })
        if (!active) return
        const entries = buildPrayerEntries(
          payload.timings,
          dateParts,
          payload.timeZone,
        )
        let tomorrowFajr: Date | null = null
        const isha = entries.find((entry) => entry.key === 'isha')
        if (isha && Date.now() >= isha.at.getTime()) {
          try {
            const next = await loadPrayerTimes({
              latitude: target.latitude,
              longitude: target.longitude,
              timeZone: target.timeZone,
              date: addDays(dateParts, 1),
              method,
              school,
              signal: controller.signal,
            })
            tomorrowFajr =
              buildPrayerEntries(
                next.payload.timings,
                addDays(dateParts, 1),
                next.payload.timeZone,
              )[0]?.at ?? null
          } catch {
            tomorrowFajr = null
          }
        }
        if (!active) return
        setState({
          status: 'ready',
          key: requestKey,
          entries,
          timeZone: payload.timeZone,
          tomorrowFajr,
        })
      } catch (error) {
        if (!active) return
        const kind =
          error instanceof PrayerTimesError ? error.kind : 'network'
        if (kind === 'aborted') return
        setState({ status: 'error', key: requestKey, kind })
      }
    }

    void run()
    return () => {
      active = false
      controller.abort()
    }
  }, [target, requestKey, method, school])

  function handleLocationChange(value: string) {
    setGpsMessage(null)
    if (value === 'gps') {
      setLocationChoice('gps')
      requestGps()
      return
    }
    setLocationChoice(value === 'auto' ? 'auto' : value)
  }

  function requestGps() {
    if (!('geolocation' in navigator)) {
      setGpsMessage(copy.gpsUnavailable)
      setLocationChoice('auto')
      return
    }
    setGpsPending(true)
    setGpsMessage(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsPending(false)
        setGpsCoords({
          // Keep the browser's precise fix inside the same privacy precision
          // the page discloses, before it reaches any cache or request.
          latitude: roundCoordinate(position.coords.latitude),
          longitude: roundCoordinate(position.coords.longitude),
          timeZone:
            Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        })
      },
      (error) => {
        setGpsPending(false)
        setGpsMessage(
          error.code === error.PERMISSION_DENIED
            ? copy.gpsDenied
            : copy.gpsUnavailable,
        )
        setLocationChoice('auto')
      },
      { timeout: 10_000, maximumAge: 0, enableHighAccuracy: false },
    )
  }

  const nextPrayer =
    viewState.status === 'ready'
      ? findNextPrayer(viewState.entries, viewState.tomorrowFajr, now)
      : null

  const formattedDate = new Intl.DateTimeFormat(INTL_LOCALE[language], {
    dateStyle: 'full',
    timeZone: target?.timeZone ?? 'UTC',
  }).format(now)

  const displayCity =
    manualCity !== null
      ? cityName(manualCity, language)
      : target?.cityLabel ?? null
  const displayCountry = countryDisplayName(
    target?.countryCode ?? null,
    language,
  )

  const errorMap: Record<string, string> = {
    timeout: copy.errorTimeout,
    malformed: copy.errorMalformed,
    network: copy.errorNetwork,
    http: copy.errorNetwork,
  }
  const errorMessage =
    viewState.status === 'error'
      ? errorMap[viewState.kind] ?? copy.errorGeneric
      : null

  const isTomorrowPrayer =
    viewState.status === 'ready' &&
    nextPrayer?.key === 'fajr' &&
    (viewState.entries[4]?.at.getTime() ?? 0) <= now.getTime()

  return (
    <div className="page-section prayer-page" lang={language} dir={direction}>
      <Container>
        <PageLanguageNav
          path="/prayer-times"
          language={language}
          label={copy.languageLabel}
        />

        <header className="prayer-hero">
          <span className="prayer-eyebrow">{copy.eyebrow}</span>
          <h1 className="prayer-title">{copy.title}</h1>
          <p className="prayer-subtitle">{copy.subtitle}</p>
        </header>

        <section className="prayer-controls" aria-label={copy.modeLabel}>
          <div className="prayer-field">
            <label className="prayer-field__label" htmlFor="prayer-location">
              {copy.modeLabel}
            </label>
            <select
              id="prayer-location"
              className="prayer-field__input"
              value={locationChoice}
              onChange={(event) => handleLocationChange(event.target.value)}
            >
              <option value="auto">{copy.modeAuto}</option>
              <option value="gps">{copy.modeGps}</option>
              {PRAYER_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {cityName(city, language)} · {countryDisplayName(city.countryCode, language)}
                </option>
              ))}
            </select>
            {gpsPending && (
              <span className="prayer-field__hint" role="status">
                {copy.locating}
              </span>
            )}
            {gpsMessage && (
              <span className="prayer-field__hint" role="alert">
                {gpsMessage}
              </span>
            )}
          </div>

          <div className="prayer-field">
            <label className="prayer-field__label" htmlFor="prayer-method">
              {copy.methodLabel}
            </label>
            <select
              id="prayer-method"
              className="prayer-field__input"
              value={method}
              onChange={(event) =>
                setMethod(event.target.value as CalculationMethod)
              }
            >
              {METHODS.map((key) => (
                <option key={key} value={key}>
                  {copy.methods[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="prayer-field">
            <label className="prayer-field__label" htmlFor="prayer-school">
              {copy.schoolLabel}
            </label>
            <select
              id="prayer-school"
              className="prayer-field__input"
              value={school}
              onChange={(event) => setSchool(event.target.value as AsrSchool)}
            >
              {SCHOOLS.map((key) => (
                <option key={key} value={key}>
                  {copy.schools[key]}
                </option>
              ))}
            </select>
          </div>
        </section>

        {viewState.status === 'loading' && (
          <div className="prayer-status" role="status" aria-busy="true">
            {copy.loading}
          </div>
        )}

        {viewState.status === 'error' && (
          <div className="prayer-status prayer-status--error" role="alert">
            <p>{errorMessage}</p>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              {copy.retry}
            </button>
          </div>
        )}

        {viewState.status === 'idle' && geoDone && !target && (
          <div className="prayer-status">
            <h2 className="prayer-status__title">{copy.noLocationTitle}</h2>
            <p>{copy.noLocationBody}</p>
            <p className="prayer-status__hint">{copy.privacyNote}</p>
          </div>
        )}

        {viewState.status === 'ready' && (
          <>
            <section className="prayer-summary" aria-label={copy.nextPrayer}>
              <div className="prayer-summary__location">
                {displayCity && (
                  <span className="prayer-summary__city">{displayCity}</span>
                )}
                {displayCountry && (
                  <span className="prayer-summary__country">
                    {displayCountry}
                  </span>
                )}
              </div>
              <dl className="prayer-summary__meta">
                <div>
                  <dt>{copy.dateLabel}</dt>
                  <dd>{formattedDate}</dd>
                </div>
                <div>
                  <dt>{copy.timezoneLabel}</dt>
                  <dd>{target?.timeZone}</dd>
                </div>
              </dl>
              {target?.detected && (
                <p className="prayer-summary__note">{copy.locationDetected}</p>
              )}

              {nextPrayer && (
                <div className="prayer-next">
                  <span className="prayer-next__label">{copy.nextPrayer}</span>
                  <span className="prayer-next__name">
                    {isTomorrowPrayer ? `${copy.tomorrow} · ` : ''}
                    {copy.prayers[nextPrayer.key]}
                  </span>
                  <span className="prayer-next__time">
                    {nextPrayer.at.toLocaleTimeString(INTL_LOCALE[language], {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: target?.timeZone,
                    })}
                  </span>
                  <span className="prayer-next__countdown">
                    <span className="prayer-next__label">{copy.remaining}</span>
                    <span role="timer" aria-live="off">
                      {formatCountdown(nextPrayer.at.getTime() - now.getTime())}
                    </span>
                  </span>
                </div>
              )}
            </section>

            <ul className="prayer-grid">
              {viewState.entries.map((entry) => {
                const isNext = nextPrayer?.key === entry.key
                return (
                  <li
                    key={entry.key}
                    className={`prayer-card${isNext ? ' prayer-card--next' : ''}`}
                  >
                    <span className="prayer-card__name">
                      {copy.prayers[entry.key]}
                    </span>
                    <span className="prayer-card__time">
                      <time dateTime={entry.at.toISOString()}>{entry.time}</time>
                    </span>
                  </li>
                )
              })}
            </ul>

            <p className="prayer-footnote">{copy.dataSource}</p>
            <p className="prayer-footnote">{copy.privacyNote}</p>
          </>
        )}
      </Container>
    </div>
  )
}
