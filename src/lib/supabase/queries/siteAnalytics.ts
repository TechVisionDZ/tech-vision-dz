import { supabase } from '../client'

// Site-wide visitor analytics (migration 0067).
//
// This is completely independent of the per-article view counter
// (incrementArticleViews / article_view_events, migrations 0033 + 0036). It
// records whole-site visits so the admin dashboard can later show traffic
// trends, and it shares nothing with article statistics.
//
// PRIVACY: the only public write path is the SECURITY DEFINER function
// record_site_visit(). There is no table-level INSERT path for anon or
// authenticated, and the function stores no IP, user agent, referrer,
// coordinates or account data. `visitorId` is the random per-browser UUID from
// src/lib/visitorId.ts — never a user id.

export async function recordSiteVisit(
  visitorId: string,
  countryCode: string | null = null,
): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('record_site_visit', {
      p_visitor_id: visitorId,
      p_country_code: countryCode,
    })
    if (error) {
      return false
    }
    return data === true
  } catch {
    // Never throws: an analytics outage must not affect the visitor.
    return false
  }
}

// ============================================================================
// Admin read layer (Phase 2B)
//
// Asymmetric error contract, on purpose:
//
//   * recordSiteVisit() above is a public, fire-and-forget write. It swallows
//     every failure because a visitor must never see an analytics error.
//
//   * The three readers below back an admin screen. They THROW on failure so
//     the page can distinguish "still loading", "failed" and "loaded" and offer
//     a retry, instead of rendering a confident-looking zero. This mirrors the
//     admin query layer convention (see src/admin/lib/adminQueries.ts).
//
// Security: every read goes through the admin-only SECURITY DEFINER aggregates
// of migration 0067. This module NEVER selects from public.site_visits, so no
// raw row (and therefore no visitor id) can reach the browser. The server
// additionally re-checks public.is_admin() inside each function and returns an
// empty/zero result for a non-admin, and anon is not granted EXECUTE at all.
//
// Day boundaries: the database buckets every day in 'Africa/Algiers' and
// returns `visit_date` as a plain calendar date. These functions pass that
// value through untouched — no timezone math happens in the data layer, so the
// database stays the single source of truth for "which day is this".
// ============================================================================

/** Window bounds accepted by the RPCs, matching the CLAMP in migration 0067. */
export const SITE_VISIT_DAYS_MIN = 1
export const SITE_VISIT_DAYS_MAX = 366

export interface SiteVisitStats {
  today: number
  yesterday: number
  last_7_days: number
  last_30_days: number
  /** Distinct visitors seen in the last 30 days (a returning visitor counts once). */
  unique_visitors_30d: number
  lifetime: number
}

export interface SiteVisitDailyPoint {
  /** Calendar day in 'Africa/Algiers', as YYYY-MM-DD, oldest first. */
  day: string
  visitors: number
}

export interface SiteVisitCountryRow {
  /** ISO 3166-1 alpha-2 code, or null when the row carries no country. */
  country_code: string | null
  visitors: number
  /** Classified visitors in the window (sum of the rows above). */
  total: number
}

// Postgres bigint/count values can arrive as a number or, if a driver ever
// switches to lossless numeric parsing, as a numeric string. Normalize to a
// finite non-negative integer and never render NaN.
function toCount(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 0
  }
  return 0
}

// The DB clamps the window anyway; clamping here too keeps the client honest and
// makes the request explicit in tests and logs.
export function clampSiteVisitDays(days: number): number {
  if (!Number.isFinite(days)) {
    return SITE_VISIT_DAYS_MAX
  }
  return Math.min(SITE_VISIT_DAYS_MAX, Math.max(SITE_VISIT_DAYS_MIN, Math.trunc(days)))
}

function mapStats(data: unknown): SiteVisitStats {
  const raw = (data ?? {}) as Partial<Record<keyof SiteVisitStats, unknown>>
  return {
    today: toCount(raw.today),
    yesterday: toCount(raw.yesterday),
    last_7_days: toCount(raw.last_7_days),
    last_30_days: toCount(raw.last_30_days),
    unique_visitors_30d: toCount(raw.unique_visitors_30d),
    lifetime: toCount(raw.lifetime),
  }
}

function mapDailyPoint(row: unknown): SiteVisitDailyPoint | null {
  if (!row || typeof row !== 'object') {
    return null
  }
  const { day, visitors } = row as { day?: unknown; visitors?: unknown }
  if (typeof day !== 'string' || day === '') {
    return null
  }
  return { day, visitors: toCount(visitors) }
}

function mapCountryRow(row: unknown): SiteVisitCountryRow | null {
  if (!row || typeof row !== 'object') {
    return null
  }
  const { country_code, visitors, total } = row as {
    country_code?: unknown
    visitors?: unknown
    total?: unknown
  }
  return {
    country_code: typeof country_code === 'string' && country_code !== '' ? country_code : null,
    visitors: toCount(visitors),
    total: toCount(total),
  }
}

/**
 * Headline counters: today, yesterday, last 7 and 30 days, distinct visitors in
 * the last 30 days, and lifetime visits. Throws when the RPC fails.
 */
export async function getSiteVisitStats(): Promise<SiteVisitStats> {
  const { data, error } = await supabase.rpc('get_site_visit_stats')
  if (error) {
    throw error
  }
  return mapStats(data)
}

/**
 * Daily visitor counts, oldest first, zero-filled by the database so a chart can
 * render a continuous axis. Throws when the RPC fails.
 */
export async function getSiteVisitDaily(days = 30): Promise<SiteVisitDailyPoint[]> {
  const { data, error } = await supabase.rpc('get_site_visit_daily', {
    p_days: clampSiteVisitDays(days),
  })
  if (error) {
    throw error
  }
  if (!Array.isArray(data)) {
    return []
  }
  return data
    .map(mapDailyPoint)
    .filter((point): point is SiteVisitDailyPoint => point !== null)
    .sort((a, b) => a.day.localeCompare(b.day))
}

/**
 * Country breakdown, most visitors first. Rows with no country are excluded by
 * the database, so an empty array means "country detection is not active yet"
 * rather than "no traffic" — the page renders an empty state for it. Throws
 * when the RPC fails.
 */
export async function getSiteVisitCountries(days = 30): Promise<SiteVisitCountryRow[]> {
  const { data, error } = await supabase.rpc('get_site_visit_countries', {
    p_days: clampSiteVisitDays(days),
  })
  if (error) {
    throw error
  }
  if (!Array.isArray(data)) {
    return []
  }
  return data
    .map(mapCountryRow)
    .filter((row): row is SiteVisitCountryRow => row !== null)
    .sort((a, b) => b.visitors - a.visitors || (a.country_code ?? '').localeCompare(b.country_code ?? ''))
}
