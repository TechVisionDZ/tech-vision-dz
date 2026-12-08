import { supabase } from '../client'

export interface DownloadLinkResolution {
  linkId: string
  destinationUrl: string
}

export async function resolveDownloadLinkBySlug(
  slug: string,
): Promise<DownloadLinkResolution | null> {
  const { data, error } = await supabase.rpc('get_download_link_by_slug', {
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

export async function recordDownloadClick(
  linkId: string,
  articleId: string | null = null,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('record_download_click', {
    p_link_id: linkId,
    p_article_id: articleId,
  })
  if (error) {
    return false
  }
  return data === true
}

// Public product-download analytics event (no auth, no IP). Fail-open.
export async function recordProductDownloadEvent(input: {
  linkId: string
  sourcePath?: string | null
  countryCode?: string | null
  articleId?: string | null
}): Promise<void> {
  try {
    await supabase.rpc('record_product_download_event', {
      p_link_id: input.linkId,
      p_source_path: input.sourcePath ?? null,
      p_country_code: input.countryCode ?? null,
      p_article_id: input.articleId ?? null,
    })
  } catch {
    // fail-open
  }
}
