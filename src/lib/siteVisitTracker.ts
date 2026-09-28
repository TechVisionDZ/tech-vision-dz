import { recordSiteVisit } from './supabase/queries/siteAnalytics'
import { getOrCreateVisitorId } from './visitorId'

// Site-wide visit tracking. Completely independent of the per-article view
// counter in viewTracker.ts: this counts whole-site visits (one per visitor per
// Algiers calendar day), that one counts article views. Neither reads or writes
// the other's data, and nothing here touches articles.views_count.
//
// Design notes:
//   * The authoritative deduplication is the database unique constraint
//     site_visits (visitor_id, visit_date) together with ON CONFLICT DO NOTHING
//     in record_site_visit(). The client guard below is only a lightweight way
//     to avoid a pointless RPC on every single page view.
//   * The guard is bucketed in Africa/Algiers — the same time zone the database
//     column default uses — so the client never disagrees with the server.
//   * The flag is an in-memory value mirrored into sessionStorage: it is not a
//     cookie, not a new tracking identifier, and it carries nothing beyond
//     today's date string. sessionStorage is cleared when the tab closes; the
//     in-memory copy keeps the guard working when storage is unavailable
//     (private mode / disabled storage).
//   * The flag is written synchronously BEFORE the request starts, so React
//     StrictMode's development double-effect cannot fire two RPCs.
//   * Country detection is not implemented yet, so the country code is always
//     sent as null. The RPC already validates and normalizes it, so wiring a
//     resolver in a later phase needs no schema change.
//   * Every failure is swallowed: analytics must never break navigation or
//     rendering. A failed attempt keeps the flag for the rest of the tab
//     session rather than retrying in a loop, which matches the existing
//     viewTracker.ts posture.

const STORAGE_KEY = 'tvdz_site_visit_day'
const ANALYTICS_TIME_ZONE = 'Africa/Algiers'
const COUNTRY_ENDPOINT = '/country'
const COUNTRY_FETCH_TIMEOUT_MS = 2000

type DayKeyPart = 'year' | 'month' | 'day'

let recordedDay: string | null = null
let inFlight = false

// Best-effort country lookup against the same-origin Cloudflare Worker (Phase
// 2C-B). The Worker reads request.cf.country only — no IP, no user agent, no
// cookies. A NULL result is a totally normal outcome (no country, Worker down,
// timeout, non-JSON/HTML fallback response, invalid code, or a strict-mode CSP
// failure) and is what the database already stores for historical visits.
async function resolveVisitorCountry(): Promise<string | null> {
  try {
    const response = await fetch(COUNTRY_ENDPOINT, {
      signal: AbortSignal.timeout(COUNTRY_FETCH_TIMEOUT_MS),
    })
    if (!response.ok) {
      return null
    }
    const body = (await response.json()) as { country?: unknown }
    if (typeof body.country !== 'string') {
      return null
    }
    const code = body.country.trim().toUpperCase()
    return /^[A-Z]{2}$/.test(code) ? code : null
  } catch {
    return null
  }
}

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ANALYTICS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

// YYYY-MM-DD in the analytics time zone. Built from formatToParts so the result
// never depends on the host locale's date ordering.
function currentDayKey(now: Date): string {
  const parts = dayFormatter.formatToParts(now)
  const pick = (type: DayKeyPart): string =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}

function readStoredDay(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? recordedDay
  } catch {
    return recordedDay
  }
}

function storeDay(day: string): void {
  recordedDay = day
  try {
    window.sessionStorage.setItem(STORAGE_KEY, day)
  } catch {
    // Non-fatal: the in-memory copy still guards this page session.
  }
}

function clearStoredDay(): void {
  recordedDay = null
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Non-fatal.
  }
}

export function resetSiteVisitTracking(): void {
  inFlight = false
  if (typeof window === 'undefined') {
    return
  }
  clearStoredDay()
}

// Records one site visit for the current visitor. Best-effort and silent.
export function trackSiteVisit(): void {
  if (typeof window === 'undefined') {
    return
  }

  const today = currentDayKey(new Date())
  if (inFlight || readStoredDay() === today) {
    return
  }

  const visitorId = getOrCreateVisitorId()
  if (!visitorId) {
    return
  }

  inFlight = true
  storeDay(today)

  // Resolve the country through the Worker, then record the visit. The guard
  // above (and the synchronous flag + storage write) is what prevents duplicate
  // RPCs; the fetch being async changes nothing about dedup.
  void (async () => {
    const countryCode = await resolveVisitorCountry()
    recordSiteVisit(visitorId, countryCode)
      .catch(() => {
        // Best-effort: a failed analytics call must never surface to the UI.
      })
      .finally(() => {
        inFlight = false
      })
  })()
}
