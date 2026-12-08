import { supabase } from '../client'

export type AppDownloadKey = 'tech-vision-dz-android' | 'noor-android'

export const APP_DOWNLOAD_STATS_KEY = 'tech-vision-dz-android'
export const TECH_VISION_APP_KEY: AppDownloadKey = 'tech-vision-dz-android'
export const NOOR_APP_KEY: AppDownloadKey = 'noor-android'

const SEED: Record<AppDownloadKey, number> = {
  'tech-vision-dz-android': 80,
  'noor-android': 150,
}

export function getAppDownloadSeed(key: AppDownloadKey): number {
  return SEED[key]
}

export async function getAppDownloadTotal(key: AppDownloadKey = TECH_VISION_APP_KEY): Promise<number | null> {
  try {
    const { data, error } = await supabase
      .from('app_download_stats')
      .select('download_count')
      .eq('app_key', key)
      .maybeSingle()

    if (error) return null
    const row = data as { download_count?: number } | null
    return typeof row?.download_count === 'number' ? row.download_count : null
  } catch {
    return null
  }
}

export async function getAllAppDownloadTotals(): Promise<Record<AppDownloadKey, number | null>> {
  const empty: Record<AppDownloadKey, number | null> = {
    'tech-vision-dz-android': null,
    'noor-android': null,
  }
  try {
    const { data, error } = await supabase
      .from('app_download_stats')
      .select('app_key, download_count')
      .in('app_key', [TECH_VISION_APP_KEY, NOOR_APP_KEY])

    if (error) return empty
    const out: Record<AppDownloadKey, number | null> = { ...empty }
    for (const row of (data ?? []) as Array<{ app_key: string; download_count: number }>) {
      if (row.app_key === TECH_VISION_APP_KEY || row.app_key === NOOR_APP_KEY) {
        out[row.app_key] = typeof row.download_count === 'number' ? row.download_count : null
      }
    }
    return out
  } catch {
    return empty
  }
}

// Records a public app download (no auth). Server validates key, increments atomically,
// and logs a privacy-safe event. Returns the new total or null on failure.
export async function recordAppDownload(
  key: AppDownloadKey = TECH_VISION_APP_KEY,
  options?: { sourcePath?: string; countryCode?: string | null },
): Promise<number | null> {
  try {
    const { data, error } = await supabase.rpc('record_app_download', {
      p_app_key: key,
      p_source_path: options?.sourcePath ?? null,
      p_country_code: options?.countryCode ?? null,
    })
    if (error) return null
    return typeof data === 'number' ? data : null
  } catch {
    return null
  }
}
