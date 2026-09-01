import { supabase } from '../client'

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
// article data. Deleted/unpublished articles are filtered out by RLS on the
// articles relation (anon/authenticated can only see published rows).
export async function getSavedArticles(): Promise<
  Array<{
    savedAt: string
    id: string
    slug: string
    title: string
    excerpt: string | null
    cover: { bucket: string | null; storagePath: string | null } | null
    publishedAt: string | null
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
      'created_at, article_id, article:articles(slug, title, excerpt, cover, published_at)',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) {
    return []
  }
  type ArticleRel = {
    slug: string | null
    title: string | null
    excerpt: string | null
    cover: { bucket: string | null; storagePath: string | null } | null
    published_at: string | null
  }
  return (data ?? []).flatMap((row) => {
    const article = (row.article as ArticleRel | ArticleRel[] | null) ?? null
    const rel = Array.isArray(article) ? article[0] : article
    if (!rel) {
      return []
    }
    const a = rel as { slug: string; title: string; excerpt: string | null; cover: { bucket: string | null; storagePath: string | null } | null; published_at: string | null }
    const cover = a.cover ?? null
    return [
      {
        savedAt: row.created_at as string,
        id: (row.article_id as string) ?? '',
        slug: a.slug ?? '',
        title: a.title ?? '',
        excerpt: a.excerpt ?? null,
        cover,
        publishedAt: a.published_at ?? null,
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
