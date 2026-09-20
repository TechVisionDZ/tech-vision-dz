import { supabase } from '../client'
import type { AppDownloadStatRow } from '../types'

// Single-row storage key for the official TECH VISION DZ Android app. Mirrors
// the CHECK constraint in migration 0066.
export const APP_DOWNLOAD_STATS_KEY = 'tech-vision-dz-android'

// Returns the total download count for the official Android app, or null when
// the stats cannot be read (missing row, RPC failure, network, unconfigured
// Supabase). Never throws — the /app counter and the APK download flow must
// survive a stats outage. A null result means "no counter to show", never an
// invented number.
export async function getAppDownloadTotal(): Promise<number | null> {
  try {
    const { data, error } = await supabase
      .from('app_download_stats')
      .select('download_count')
      .eq('app_key', APP_DOWNLOAD_STATS_KEY)
      .maybeSingle()

    if (error) {
      return null
    }

    const row = data as Pick<AppDownloadStatRow, 'download_count'> | null
    return typeof row?.download_count === 'number' ? row.download_count : null
  } catch {
    return null
  }
}

// Records one download event through the SECURITY DEFINER RPC
// (increment_app_download_count). Fire-and-forget: the caller never waits on
// it and never fails because of it — the existing download action must proceed
// even if the counter is unreachable.
export async function recordAppDownload(): Promise<void> {
  try {
    const { error } = await supabase.rpc('increment_app_download_count')
    if (error) {
      return
    }
  } catch {
    return
  }
}