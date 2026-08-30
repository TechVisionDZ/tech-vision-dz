import { supabase } from '../client'
import type { PublicAuthor } from '../types'

const authorSelect = `
  id,
  slug,
  avatar_url,
  is_active,
  author_translations (
    language_code,
    display_name,
    bio,
    slug
  )
`

function toPublicAuthor(
  row: {
    id: string
    slug: string
    avatar_url: string | null
    author_translations: {
      language_code: string
      display_name: string
      bio: string | null
      slug: string
    }[]
  },
  languageCode: string,
): PublicAuthor | null {
  const translation = row.author_translations.find(
    (t) => t.language_code === languageCode,
  )
  if (!translation) {
    return null
  }
  return {
    id: row.id,
    slug: translation.slug,
    name: translation.display_name,
    bio: translation.bio,
    avatarUrl: row.avatar_url,
  }
}

export async function getAuthors(
  languageCode = 'ar',
): Promise<PublicAuthor[]> {
  const { data, error } = await supabase
    .from('authors')
    .select(authorSelect)
    .eq('is_active', true)

  if (error) {
    throw error
  }

  const authors = (data ?? []).map((row) => toPublicAuthor(row, languageCode))
  return authors.filter((author): author is PublicAuthor => author !== null)
}

export async function getAuthorBySlug(
  slug: string,
  languageCode = 'ar',
): Promise<PublicAuthor | null> {
  const { data, error } = await supabase
    .from('authors')
    .select(authorSelect)
    .eq('author_translations.slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data ? toPublicAuthor(data, languageCode) : null
}
