import { supabase } from '../client'
import type { PublicTag } from '../types'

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
  languageCode = 'ar',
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
  languageCode = 'ar',
): Promise<PublicTag | null> {
  // PostgREST embedded filters on a to-many relation (tag_translations) are
  // unreliable here. Fetch the active tags list instead and resolve the slug
  // in JS, consistent with categories.
  const tags = await getPublishedTags(languageCode)
  return tags.find((tag) => tag.slug === slug) ?? null
}