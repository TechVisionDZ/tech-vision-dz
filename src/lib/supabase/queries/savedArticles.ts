import { supabase } from '../client'
import { DEFAULT_LANGUAGE } from '../../locale'

// Fetch the set of article ids the current user has saved.
export async function getSavedArticleIds(): Promise<string[]> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) {
    return []
  }
  const { data, error } = await supabase
    .from('saved_articles')
    .select('article_id')
    .eq('user_id', userId)
  if (error) {
    return []
  }
  return (data ?? []).map((row) => row.article_id as string)
}

// Fetch full saved-article rows for the current user, joining published
// article data (title/slug/excerpt come from the localized
// article_translations; the cover from article_media role='cover' → media).
// Deleted/unpublished articles are filtered out by RLS on the articles
// relation (anon/authenticated can only see published rows).
// The publication date is deliberately not selected: it is not displayed in
// the saved list, so requesting it would only widen the exposed surface.
export async function getSavedArticles(): Promise<
  Array<{
    savedAt: string
    id: string
    slug: string
    title: string
    excerpt: string | null
    cover: { bucket: string | null; storagePath: string | null } | null
  }>
> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) {
    return []
  }
  const { data, error } = await supabase
    .from('saved_articles')
    .select(
      `created_at,
       article_id,
       article:articles (
         id,
         article_translations (
           language_code,
           title,
           slug,
           excerpt
         ),
         article_media (
           role,
           media (
             storage_path,
             bucket
           )
         )
       )`,
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) {
    return []
  }
  type TranslationRel = {
    language_code: string
    title: string | null
    slug: string | null
    excerpt: string | null
  }
  type MediaRel = { storage_path: string | null; bucket: string | null }
  type ArticleRel = {
    id: string
    article_translations?: TranslationRel[] | null
    article_media?: Array<{
      role: string | null
      media?: MediaRel | MediaRel[] | null
    }> | null
  }
  type Row = {
    created_at: string
    article_id: string
    article: ArticleRel | ArticleRel[] | null
  }

  return (data ?? []).flatMap((raw) => {
    const row = raw as Row
    const article = Array.isArray(row.article) ? row.article[0] : row.article
    if (!article) {
      return []
    }
    const translations = article.article_translations ?? []
    const translation =
      translations.find((t) => t.language_code === DEFAULT_LANGUAGE) ??
      translations[0]
    if (!translation) {
      return []
    }
    const coverLink = (article.article_media ?? []).find(
      (m) => m.role === 'cover',
    )
    const media = Array.isArray(coverLink?.media)
      ? coverLink.media[0]
      : coverLink?.media
    return [
      {
        savedAt: row.created_at as string,
        id: (row.article_id as string) ?? '',
        slug: translation.slug ?? '',
        title: translation.title ?? '',
        excerpt: translation.excerpt ?? null,
        cover:
          media?.bucket && media.storage_path
            ? { bucket: media.bucket, storagePath: media.storage_path }
            : null,
      },
    ]
  })
}

// Save an article for the current user. Returns false when not signed in.
export async function saveArticle(articleId: string): Promise<boolean> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) {
    return false
  }
  const { error } = await supabase.from('saved_articles').insert({
    user_id: userId,
    article_id: articleId,
  })
  if (error) {
    return false
  }
  return true
}

// Remove a saved article. Returns false when not signed in.
export async function unsaveArticle(articleId: string): Promise<boolean> {
  const user = await supabase.auth.getUser()
  const userId = user.data.user?.id
  if (!userId) {
    return false
  }
  const { error } = await supabase
    .from('saved_articles')
    .delete()
    .eq('user_id', userId)
    .eq('article_id', articleId)
  if (error) {
    return false
  }
  return true
}

// Preferred way to toggle a bookmark: given the current set of saved ids,
// returns the new set and performs the write. This keeps a single source of
// truth for the UI state while deduplicating the server side via the PK.
export async function toggleSave(
  articleId: string,
  isSaved: boolean,
): Promise<boolean> {
  if (isSaved) {
    return unsaveArticle(articleId)
  }
  return saveArticle(articleId)
}
