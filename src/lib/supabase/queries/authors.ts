import { supabase } from '../client'
import type { PublicAuthor } from '../types'
import { DEFAULT_LANGUAGE } from '../../locale'

// The public author surface reads from the public_authors view (migration
// 0042), which exposes only safe columns (id, slug, avatar_url, is_active) and
// author_translations as a self-contained JSON array. profile_id is never
// selected or exposed.
const authorSelect = `
  id,
  slug,
  avatar_url,
  is_active,
  author_translations
`

interface PublicAuthorRow {
  id: string
  slug: string
  avatar_url: string | null
  is_active: boolean
  author_translations: {
    language_code: string
    display_name: string
    bio: string | null
    slug: string
  }[]
}

function toPublicAuthor(
  row: PublicAuthorRow,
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
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicAuthor[]> {
  const { data, error } = await supabase
    .from('public_authors')
    .select(authorSelect)
    .eq('is_active', true)

  if (error) {
    throw error
  }

  const authors = (data ?? []).map((row) =>
    toPublicAuthor(row as PublicAuthorRow, languageCode),
  )
  return authors.filter((author): author is PublicAuthor => author !== null)
}

export async function getAuthorBySlug(
  slug: string,
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicAuthor | null> {
  // The view carries translations as a JSON column, so a PostgREST nested
  // filter cannot target translation.slug. Matching the localized slug in JS
  // is consistent with the project's existing author-article filtering
  // (getPublishedArticlesByAuthor) and is fine for the small author set.
  const { data, error } = await supabase
    .from('public_authors')
    .select(authorSelect)
    .eq('is_active', true)

  if (error) {
    throw error
  }

  for (const row of (data ?? []) as PublicAuthorRow[]) {
    const hit = row.author_translations.find((t) => t.slug === slug)
    if (hit) {
      const author = toPublicAuthor(row, languageCode)
      if (author && author.slug === slug) {
        return author
      }
    }
  }
  return null
}
