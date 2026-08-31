import { supabase } from '../client'
import type {
  ArticleRowWithRelations,
  PublicArticle,
  PublicAuthor,
  PublicCategory,
  PublicTag,
} from '../types'

const articleSelect = `
  id,
  status,
  featured,
  published_at,
  reading_time_minutes,
  views_count,
  author_id,
  category_id,
  article_translations (
    language_code,
    title,
    slug,
    excerpt,
    body,
    seo_title,
    meta_description,
    keywords
  ),
  authors (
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
  ),
  categories (
    id,
    slug,
    is_active,
    category_translations (
      language_code,
      name,
      slug,
      description
    )
  ),
  article_tags (
    tags (
      id,
      slug,
      is_active,
      tag_translations (
        language_code,
        label,
        slug
      )
    )
  ),
  article_media (
    role,
    sort_order,
    caption,
    media (
      id,
      type,
      storage_path,
      bucket,
      alt_text
    )
  )
`

function toPublicCategory(
  row: ArticleRowWithRelations,
  languageCode: string,
): PublicCategory | null {
  const category = row.categories
  if (!category) {
    return null
  }
  const translation =
    category.category_translations.find((t) => t.language_code === languageCode) ??
    category.category_translations[0] ??
    null
  if (!translation) {
    return null
  }
  return {
    id: category.id,
    slug: translation.slug,
    name: translation.name,
    description: translation.description,
  }
}

function toPublicAuthor(
  row: ArticleRowWithRelations,
  languageCode: string,
): PublicAuthor | null {
  const author = row.authors
  if (!author) {
    return null
  }
  const translation =
    author.author_translations.find((t) => t.language_code === languageCode) ??
    author.author_translations[0] ??
    null
  if (!translation) {
    return null
  }
  return {
    id: author.id,
    slug: translation.slug,
    name: translation.display_name,
    bio: translation.bio,
    avatarUrl: author.avatar_url,
  }
}

function toPublicTags(
  row: ArticleRowWithRelations,
  languageCode: string,
): PublicTag[] {
  const tags: PublicTag[] = []
  for (const link of row.article_tags ?? []) {
    const tag = link.tags
    const translation =
      tag?.tag_translations.find((t) => t.language_code === languageCode) ??
      tag?.tag_translations[0] ??
      null
    if (tag && translation) {
      tags.push({
        id: tag.id,
        slug: translation.slug,
        label: translation.label,
      })
    }
  }
  return tags
}

function toPublicArticle(
  row: ArticleRowWithRelations,
  languageCode: string,
): PublicArticle | null {
  // The embedded article_translations array is NOT automatically filtered by
  // the parent `.eq('article_translations.language_code', ...)` filter, so it
  // can contain every locale. Always match the requested language first,
  // falling back to the first translation, so the title/body/slug rendered on
  // the public site never accidentally come from the wrong locale.
  const translation =
    row.article_translations.find((t) => t.language_code === languageCode) ??
    row.article_translations[0]
  if (!translation) {
    return null
  }
  const coverLink = (row.article_media ?? []).find((m) => m.role === 'cover')
  return {
    id: row.id,
    slug: translation.slug,
    title: translation.title,
    excerpt: translation.excerpt,
    body: translation.body,
    publishedAt: row.published_at ?? '',
    featured: row.featured,
    readingTimeMinutes: row.reading_time_minutes,
    viewsCount: row.views_count ?? 0,
    category: toPublicCategory(row, languageCode),
    author: toPublicAuthor(row, languageCode),
    tags: toPublicTags(row, languageCode),
    cover: coverLink?.media
      ? {
          storagePath: coverLink.media.storage_path,
          bucket: coverLink.media.bucket,
          alt: coverLink.media.alt_text,
        }
      : null,
  }
}

export async function getPublishedArticles(
  languageCode = 'ar',
): Promise<PublicArticle[]> {
  const { data, error } = await supabase
    .from('articles')
    .select(articleSelect)
    .eq('status', 'published')
    .eq('article_translations.language_code', languageCode)
    .order('published_at', { ascending: false })

  if (error) {
    throw error
  }

  const rows = (data ?? []) as unknown as ArticleRowWithRelations[]
  const articles = rows.map((row) => toPublicArticle(row, languageCode))
  return articles.filter(
    (article): article is PublicArticle => article !== null,
  )
}

export async function getPublishedArticleBySlug(
  slug: string,
  languageCode = 'ar',
): Promise<PublicArticle | null> {
  // PostgREST embedded filters on article_translations (a to-many relation)
  // are unreliable here: combining slug + language_code filters returns the
  // wrong row with an empty translations join. Fetch the reliable published
  // list (same fields) and resolve the slug in JS instead.
  const articles = await getPublishedArticles(languageCode)
  return articles.find((article) => article.slug === slug) ?? null
}

export async function getFeaturedArticles(
  languageCode = 'ar',
): Promise<PublicArticle[]> {
  const { data, error } = await supabase
    .from('articles')
    .select(articleSelect)
    .eq('status', 'published')
    .eq('featured', true)
    .eq('article_translations.language_code', languageCode)
    .order('published_at', { ascending: false })

  if (error) {
    throw error
  }

  const rows = (data ?? []) as unknown as ArticleRowWithRelations[]
  const articles = rows.map((row) => toPublicArticle(row, languageCode))
  return articles.filter(
    (article): article is PublicArticle => article !== null,
  )
}

export async function getPublishedArticlesByCategory(
  categorySlug: string,
  languageCode = 'ar',
): Promise<PublicArticle[]> {
  // The embedded REST filter on categories.category_translations.slug is
  // unreliable (ignored, returning every article). Filter in JS instead.
  const articles = await getPublishedArticles(languageCode)
  return articles.filter((article) => article.category?.slug === categorySlug)
}

export async function getPublishedArticlesByAuthor(
  authorSlug: string,
  languageCode = 'ar',
): Promise<PublicArticle[]> {
  // The embedded REST filter on authors.author_translations.slug is
  // unreliable (ignored, returning every article). Filter in JS instead.
  const articles = await getPublishedArticles(languageCode)
  return articles.filter((article) => article.author?.slug === authorSlug)
}

export async function getPublishedArticlesByTag(
  tagSlug: string,
  languageCode = 'ar',
): Promise<PublicArticle[]> {
  // The embedded REST filter on article_tags.tags.tag_translations.slug is
  // unreliable (ignored, returning every article). Filter in JS instead.
  const articles = await getPublishedArticles(languageCode)
  return articles.filter((article) =>
    article.tags.some((tag) => tag.slug === tagSlug),
  )
}

export async function incrementArticleViews(articleId: string): Promise<void> {
  const { error } = await supabase.rpc('increment_article_views', {
    p_article_id: articleId,
  })
  if (error) {
    throw error
  }
}
