import { supabase } from '../client'
import type {
  ArticleRowWithRelations,
  PublicArticle,
  PublicArticleSoftware,
  PublicArticleVideo,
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
  video_url,
  software_name,
  software_version,
  download_url,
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

function toPublicVideo(
  row: ArticleRowWithRelations,
  videoLink: { media: ArticleRowWithRelations['article_media'][number]['media'] } | undefined,
): PublicArticleVideo | null {
  const url = row.video_url?.trim()
  if (url) {
    return { kind: 'embed', url }
  }
  const media = videoLink?.media
  if (media?.bucket && media.storage_path) {
    return { kind: 'upload', storagePath: media.storage_path, bucket: media.bucket }
  }
  return null
}

function toPublicSoftware(
  row: ArticleRowWithRelations,
  downloadLink: { media: ArticleRowWithRelations['article_media'][number]['media'] } | undefined,
): PublicArticleSoftware | null {
  const name = row.software_name?.trim()
  if (!name) {
    return null
  }
  const media = downloadLink?.media
  return {
    name,
    version: row.software_version ?? null,
    downloadUrl: row.download_url?.trim() || null,
    downloadFile:
      media?.bucket && media.storage_path
        ? { storagePath: media.storage_path, bucket: media.bucket }
        : null,
  }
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
  const videoLink = (row.article_media ?? []).find((m) => m.role === 'video')
  const downloadLink = (row.article_media ?? []).find((m) => m.role === 'download')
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
    video: toPublicVideo(row, videoLink),
    software: toPublicSoftware(row, downloadLink),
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
  // Database-level lookup via a dedicated RPC that filters by slug + language
  // and returns a single composed JSON document (see migration 0037). This
  // avoids the O(N) "fetch everything, then filter in JS" fallback.
  const { data, error } = await supabase.rpc('get_published_article_by_slug', {
    p_slug: slug,
    p_lang: languageCode,
  })
  if (error) {
    throw error
  }
  if (!data) {
    return null
  }
  return mapRpcArticle(data, languageCode)
}

// Maps the JSONB document returned by get_published_article_by_slug into the
// same PublicArticle shape produced by the relational queries.
function mapRpcArticle(
  doc: {
    id: string
    featured: boolean
    published_at: string | null
    reading_time_minutes: number | null
    views_count: number
    translation: {
      language_code: string
      title: string
      slug: string
      excerpt: string | null
      body: string | null
    } | null
    author: {
      avatar_url: string | null
      name: string | null
      bio: string | null
    } | null
    category: {
      slug: string
      name: string
      description: string | null
    } | null
    tags: { slug: string; label: string }[]
    cover: {
      storage_path: string | null
      bucket: string | null
      alt: string | null
    } | null
    video:
      | { kind: 'embed'; url: string }
      | { kind: 'upload'; storage_path: string | null; bucket: string | null }
      | null
    software: {
      name: string
      version: string | null
      download_url: string | null
    } | null
    download: {
      storage_path: string | null
      bucket: string | null
      original_name: string | null
    } | null
  },
  languageCode: string,
): PublicArticle | null {
  const translation = doc.translation
  if (!translation || translation.language_code !== languageCode) {
    return null
  }
  return {
    id: doc.id,
    slug: translation.slug,
    title: translation.title,
    excerpt: translation.excerpt,
    body: translation.body,
    publishedAt: doc.published_at ?? '',
    featured: doc.featured,
    readingTimeMinutes: doc.reading_time_minutes,
    viewsCount: doc.views_count ?? 0,
    category: doc.category
      ? { id: '', slug: doc.category.slug, name: doc.category.name, description: doc.category.description }
      : null,
    author: doc.author
      ? {
          id: '',
          slug: '',
          name: doc.author.name ?? '',
          bio: doc.author.bio,
          avatarUrl: doc.author.avatar_url,
        }
      : null,
    tags: (doc.tags ?? []).map((tag) => ({ id: '', slug: tag.slug, label: tag.label })),
    cover: doc.cover
      ? {
          storagePath: doc.cover.storage_path,
          bucket: doc.cover.bucket,
          alt: doc.cover.alt,
        }
      : null,
    video: doc.video
      ? doc.video.kind === 'embed'
        ? { kind: 'embed', url: doc.video.url }
        : {
            kind: 'upload',
            storagePath: doc.video.storage_path ?? '',
            bucket: doc.video.bucket ?? '',
          }
      : null,
    software: doc.software
      ? {
          name: doc.software.name,
          version: doc.software.version ?? null,
          downloadUrl: doc.software.download_url ?? null,
          downloadFile:
            doc.download?.bucket && doc.download.storage_path
              ? {
                  storagePath: doc.download.storage_path,
                  bucket: doc.download.bucket,
                }
              : null,
        }
      : null,
  }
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

export async function incrementArticleViews(
  articleId: string,
  visitorId?: string,
): Promise<void> {
  const { error } = await supabase.rpc('increment_article_views', {
    p_article_id: articleId,
    p_visitor_id: visitorId ?? '',
  })
  if (error) {
    throw error
  }
}
