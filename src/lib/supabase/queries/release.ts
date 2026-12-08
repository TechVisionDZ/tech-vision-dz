import { supabase } from '../client'

export type OfficialReleaseAppKey = 'tech-vision-dz-android' | 'noor-android'

export async function getOfficialReleaseUrl(appKey: OfficialReleaseAppKey): Promise<string | null> {
  const { data, error } = await supabase.rpc('get_official_release_url', { p_app_key: appKey })
  if (error) return null
  return typeof data === 'string' && /^https:\/\//i.test(data) ? data : null
}
