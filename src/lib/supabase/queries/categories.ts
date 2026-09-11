import { supabase } from '../client'
import type { PublicCategory } from '../types'
import { DEFAULT_LANGUAGE } from '../../locale'

const categorySelect = `
  id,
  slug,
  is_active,
  category_translations (
    language_code,
    name,
    slug,
    description
  )
`

function toPublicCategory(
  row: {
    id: string
    slug: string | null
    category_translations: {
      language_code: string
      name: string
      slug: string
      description: string | null
    }[]
  },
  languageCode: string,
): PublicCategory | null {
  const translation = row.category_translations.find(
    (t) => t.language_code === languageCode,
  )
  if (!translation) {
    return null
  }
  return {
    id: row.id,
    slug: translation.slug,
    name: translation.name,
    description: translation.description,
  }
}

export async function getPublishedCategories(
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicCategory[]> {
  const { data, error } = await supabase
    .from('categories')
    .select(categorySelect)
    .eq('is_active', true)
    .order('sort_order')

  if (error) {
    throw error
  }

  const categories = (data ?? []).map((row) =>
    toPublicCategory(row, languageCode),
  )
  return categories.filter(
    (category): category is PublicCategory => category !== null,
  )
}

export async function getPublishedCategoryBySlug(
  slug: string,
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicCategory | null> {
  // The embedded REST filter on category_translations.slug is unreliable
  // (ignored, returning multiple rows), which breaks .maybeSingle(). Resolve
  // the slug in JavaScript from the active-category list instead.
  const categories = await getPublishedCategories(languageCode)
  return categories.find((category) => category.slug === slug) ?? null
}
