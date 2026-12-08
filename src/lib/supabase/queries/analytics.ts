import { supabase } from '../client'
import { getOrCreateVisitorId } from '../../visitorId'

export interface SiteVisitStats {
  today: number
  yesterday: number
  last_7_days: number
  last_30_days: number
  unique_visitors_30d: number
  lifetime: number
}

export interface SiteVisitDailyPoint { day: string; visitors: number }
export interface SiteVisitCountryPoint { country_code: string; visitors: number; total: number }
export interface SiteVisitTopPage { page_path: string; visitors: number }
export interface SiteVisitRecentRow { visited_at: string; visit_date: string; country_code: string | null; page_path: string | null }

export async function recordSiteVisit(countryCode: string | null, pagePath?: string | null): Promise<void> {
  const visitorId = getOrCreateVisitorId()
  if (!visitorId) return
  try {
    await supabase.rpc('record_site_visit', {
      p_visitor_id: visitorId,
      p_country_code: countryCode,
      p_page_path: pagePath ?? null,
    })
  } catch {
    // fail-open
  }
}

export async function getSiteVisitStats(): Promise<SiteVisitStats | null> {
  const { data, error } = await supabase.rpc('get_site_visit_stats')
  if (error) return null
  return (data ?? null) as SiteVisitStats | null
}

export async function getSiteVisitDaily(days: number): Promise<SiteVisitDailyPoint[]> {
  const { data, error } = await supabase.rpc('get_site_visit_daily', { p_days: days })
  if (error) return []
  return ((data ?? []) as Array<{ day: string; visitors: number | string }>).map((r) => ({
    day: String(r.day),
    visitors: typeof r.visitors === 'number' ? r.visitors : Number(r.visitors ?? 0),
  }))
}

export async function getSiteVisitCountries(days: number): Promise<SiteVisitCountryPoint[]> {
  const { data, error } = await supabase.rpc('get_site_visit_countries', { p_days: days })
  if (error) return []
  return ((data ?? []) as Array<{ country_code: string; visitors: number | string; total: number | string }>).map((r) => ({
    country_code: String(r.country_code),
    visitors: typeof r.visitors === 'number' ? r.visitors : Number(r.visitors ?? 0),
    total: typeof r.total === 'number' ? r.total : Number(r.total ?? 0),
  }))
}

export async function getSiteVisitTopPages(days: number, limit = 20): Promise<SiteVisitTopPage[]> {
  const { data, error } = await supabase.rpc('get_site_visit_top_pages', { p_days: days, p_limit: limit })
  if (error) return []
  return ((data ?? []) as Array<{ page_path: string; visitors: number | string }>).map((r) => ({
    page_path: String(r.page_path ?? ''),
    visitors: typeof r.visitors === 'number' ? r.visitors : Number(r.visitors ?? 0),
  }))
}

export async function getSiteVisitRecent(limit = 100): Promise<SiteVisitRecentRow[]> {
  const { data, error } = await supabase.rpc('get_site_visit_recent', { p_limit: limit })
  if (error) return []
  return (data ?? []) as SiteVisitRecentRow[]
}

export interface DownloadAnalyticsSummary { total: number; today: number; last_7_days: number; last_30_days: number }
export interface DownloadDailyPoint { day: string; downloads: number }
export interface DownloadTopProduct { product_key: string; product_name: string; downloads: number }
export interface DownloadCountryPoint { country_code: string; downloads: number }

export async function getDownloadAnalyticsSummary(): Promise<DownloadAnalyticsSummary | null> {
  const { data, error } = await supabase.rpc('get_download_analytics_summary')
  if (error) return null
  return (data ?? null) as DownloadAnalyticsSummary | null
}
export async function getDownloadAnalyticsDaily(days: number): Promise<DownloadDailyPoint[]> {
  const { data, error } = await supabase.rpc('get_download_analytics_daily', { p_days: days })
  if (error) return []
  return ((data ?? []) as Array<{ day: string; downloads: number | string }>).map((r) => ({ day: String(r.day), downloads: Number(r.downloads ?? 0) }))
}
export async function getDownloadAnalyticsTopProducts(days: number, limit = 20): Promise<DownloadTopProduct[]> {
  const { data, error } = await supabase.rpc('get_download_analytics_top_products', { p_days: days, p_limit: limit })
  if (error) return []
  return (data ?? []) as DownloadTopProduct[]
}
export async function getDownloadAnalyticsCountries(days: number): Promise<DownloadCountryPoint[]> {
  const { data, error } = await supabase.rpc('get_download_analytics_countries', { p_days: days })
  if (error) return []
  return (data ?? []) as DownloadCountryPoint[]
}
