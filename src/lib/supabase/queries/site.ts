import { supabase } from '../client'
import type { PublicSiteSettings, SocialLinkRow } from '../types'

export async function getSiteSettings(): Promise<PublicSiteSettings | null> {
  const { data, error } = await supabase
    .from('site_settings')
    .select(
      'site_name, tagline, description, default_language, logo_path, logo_dark_path, about_content, contact_content',
    )
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      // No settings row exists yet — callers fall back to defaults.
      return null
    }
    throw error
  }

  return data as PublicSiteSettings
}

export async function getActiveSocialLinks(): Promise<SocialLinkRow[]> {
  const { data, error } = await supabase
    .from('social_links')
    .select('id, platform, url, sort_order')
    .eq('is_active', true)
    .order('sort_order')

  if (error) {
    throw error
  }

  return (data ?? []) as SocialLinkRow[]
}
