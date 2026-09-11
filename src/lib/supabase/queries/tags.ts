import { supabase } from '../client'
import type { PublicTag } from '../types'
import { DEFAULT_LANGUAGE } from '../../locale'

const tagSelect = `
  id,
  slug,
  is_active,
  tag_translations (
    language_code,
    label,
    slug
  )
`

function toPublicTag(
  row: {
    id: string
    slug: string | null
    tag_translations: {
      language_code: string
      label: string
      slug: string
    }[]
  },
  languageCode: string,
): PublicTag | null {
  const translation = row.tag_translations.find(
    (t) => t.language_code === languageCode,
  )
  if (!translation) {
    return null
  }
  return {
    id: row.id,
    slug: translation.slug,
    label: translation.label,
  }
}

export async function getPublishedTags(
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicTag[]> {
  const { data, error } = await supabase
    .from('tags')
    .select(tagSelect)
    .eq('is_active', true)
    .order('sort_order')

  if (error) {
    throw error
  }

  const tags = (data ?? []).map((row) => toPublicTag(row, languageCode))
  return tags.filter((tag): tag is PublicTag => tag !== null)
}

export async function getPublishedTagBySlug(
  slug: string,
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicTag | null> {
  // The embedded REST filter on tag_translations.slug is unreliable (ignored,
  // returning multiple rows), which breaks .maybeSingle(). Resolve the slug in
  // JavaScript from the active-tag list instead, matching the proven pattern
  // used for categories and authors.
  const tags = await getPublishedTags(languageCode)
  return tags.find((tag) => tag.slug === slug) ?? null
}