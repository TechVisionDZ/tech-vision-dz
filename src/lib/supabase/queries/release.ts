import { supabase } from '../client'
import { noteyRelease } from '../../notey-release'

export type OfficialReleaseAppKey =
  | 'tech-vision-dz-android'
  | 'noor-android'
  | 'notey-android'

// Notey has no row in app_release_targets yet. Its verified release URL is
// tracked in src/lib/notey-release.generated.json, so the release gate resolves
// it locally and still requires an authenticated session before redirecting.
export const NOTEY_RELEASE_APP_KEY: OfficialReleaseAppKey = 'notey-android'

export async function getOfficialReleaseUrl(appKey: OfficialReleaseAppKey): Promise<string | null> {
  if (appKey === NOTEY_RELEASE_APP_KEY) {
    return /^https:\/\//i.test(noteyRelease.releaseUrl) ? noteyRelease.releaseUrl : null
  }
  const { data, error } = await supabase.rpc('get_official_release_url', { p_app_key: appKey })
  if (error) return null
  return typeof data === 'string' && /^https:\/\//i.test(data) ? data : null
}
