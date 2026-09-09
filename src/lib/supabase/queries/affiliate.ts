import { supabase } from '../client'

export interface AffiliateLinkResolution {
  linkId: string
  destinationUrl: string
}

// Resolves an active affiliate link by slug via the controlled SECURITY
// DEFINER function. Returns null when the link does not exist or is not
// active. The destination_url is only ever exposed through this function —
// there is no public SELECT policy on affiliate_links.
export async function resolveAffiliateLinkBySlug(
  slug: string,
): Promise<AffiliateLinkResolution | null> {
  const { data, error } = await supabase.rpc('get_affiliate_link_by_slug', {
    p_slug: slug,
  })
  if (error) {
    return null
  }
  const row = (data ?? []) as { link_id: string; destination_url: string }[]
  const first = row[0]
  if (!first) {
    return null
  }
  return { linkId: first.link_id, destinationUrl: first.destination_url }
}

// Records a click for an affiliate link. Returns true only if the link was
// found, active, and the click was inserted. Safe to call for any link id —
// invalid values simply return false with no side effects.
export async function recordAffiliateClick(
  linkId: string,
  articleId: string | null = null,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('record_affiliate_click', {
    p_link_id: linkId,
    p_article_id: articleId,
  })
  if (error) {
    return false
  }
  return data === true
}