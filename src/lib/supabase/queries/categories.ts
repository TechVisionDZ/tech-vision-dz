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
  // Direct single-row lookup using the embedded translation filter at the
  // database level (avoids fetching the whole active-category list in JS).
  const { data, error } = await supabase
    .from('categories')
    .select(categorySelect)
    .eq('is_active', true)
    .eq('category_translations.slug', slug)
    .eq('category_translations.language_code', languageCode)
    .maybeSingle()

  if (error) {
    throw error
  }
  return data ? toPublicCategory(data, languageCode) : null
}
