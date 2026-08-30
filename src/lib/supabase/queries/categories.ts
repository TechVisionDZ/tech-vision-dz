import { supabase } from '../client'
import type { PublicCategory } from '../types'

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
  languageCode = 'ar',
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
  languageCode = 'ar',
): Promise<PublicCategory | null> {
  // PostgREST embedded filters on a to-many relation (category_translations)
  // are unreliable here (they ignore the filter and/or return an empty join).
  // Fetch the active categories list instead and resolve the slug in JS.
  const categories = await getPublishedCategories(languageCode)
  return categories.find((category) => category.slug === slug) ?? null
}
