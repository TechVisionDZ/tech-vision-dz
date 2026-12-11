import { supabase } from '../client'
import type {
  ArticleCardRowWithRelations,
  ArticleRowWithRelations,
  PublicArticle,
  PublicArticleSoftware,
  PublicArticleVideo,
  PublicAuthor,
  PublicCategory,
  PublicTag,
} from '../types'
import { DEFAULT_LANGUAGE, isSupportedLanguage, type LanguageCode } from '../../locale'

const articleSelect = `
  id,
  status,
  featured,
  pinned,
  pin_priority,
  published_at,
  reading_time_minutes,
  author_id,
  category_id,
  affiliate_link_id,
  download_link_id,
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
    keywords,
    status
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

// Lean projection for the article-card / listing reads (homepage feeds, news
// pagination, featured rail). ArticleCard renders only a localized
// title/excerpt/slug, the category label, the author name+slug, the reading
// time, the cover image and the video play badge — so everything the full
// `articleSelect` carries for the detail view is dead weight here: article body
// HTML, seo_title/meta_description/keywords, the tag relation, the download /
// software / affiliate columns, and author bio / category description.
//
// `video_url` and the video-role media row are deliberately kept: ArticleCard
// renders a play badge for both embed and uploaded videos. `published_at` stays
// because it drives the feed ordering and the `count: 'exact'` pagination
// window; `featured` is a single boolean that is part of the public DTO.
const articleCardSelect = `
  id,
  featured,
  pinned,
  pin_priority,
  published_at,
  reading_time_minutes,
  video_url,
  article_translations (
    language_code,
    title,
    slug,
    excerpt
  ),
  authors (
    id,
    slug,
    avatar_url,
    author_translations (
      language_code,
      display_name,
      slug
    )
  ),
  categories (
    id,
    category_translations (
      language_code,
      name,
      slug
    )
  ),
  article_media (
    role,
    media (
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
  const galleryLinks = (row.article_media ?? [])
    .filter((m) => m.role === 'gallery')
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  return {
    id: row.id,
    slug: translation.slug,
    title: translation.title,
    excerpt: translation.excerpt,
    seoTitle: translation.seo_title,
    metaDescription: translation.meta_description,
    body: translation.body,
    publishedAt: row.published_at ?? '',
    featured: row.featured,
    pinned: row.pinned,
    pinPriority: row.pin_priority,
    readingTimeMinutes: row.reading_time_minutes,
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
    gallery: galleryLinks
      .map((m) =>
        m.media
          ? { storagePath: m.media.storage_path, bucket: m.media.bucket, alt: m.media.alt_text }
          : null,
      )
      .filter((g): g is { storagePath: string; bucket: string; alt: string | null } => g !== null),
    video: toPublicVideo(row, videoLink),
    software: toPublicSoftware(row, downloadLink),
    affiliateLinkId: row.affiliate_link_id ?? null,
    // downloadLink is intentionally NOT resolved here: download_links has no
    // public SELECT policy, and joining it under RLS would either leak
    // destination_url to logged-in visitors or return nothing. The full
    // article view (the only surface that renders the download button) reads
    // through get_published_article_by_slug, which resolves the slug via the
    // nested SECURITY DEFINER function.
    downloadLink: null,
  }
}

// ---- Article-card mapping ---------------------------------------------------
// Mirrors toPublicArticle's locale resolution exactly: the embedded
// article_translations array is not reliably narrowed by the parent
// `.eq('article_translations.language_code', ...)` filter, so the requested
// language is matched first and the first available translation is the
// fallback. This keeps multilingual card behaviour identical to the detail and
// search reads.

function toCardCategory(
  row: ArticleCardRowWithRelations,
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
    description: null,
  }
}

function toCardAuthor(
  row: ArticleCardRowWithRelations,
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
    bio: null,
    avatarUrl: author.avatar_url,
  }
}

function toCardVideo(
  videoUrl: string | null,
  videoLink: ArticleCardRowWithRelations['article_media'][number] | undefined,
): PublicArticleVideo | null {
  const url = videoUrl?.trim()
  if (url) {
    return { kind: 'embed', url }
  }
  const media = videoLink?.media
  if (media?.bucket && media.storage_path) {
    return { kind: 'upload', storagePath: media.storage_path, bucket: media.bucket }
  }
  return null
}

// Produces the same PublicArticle contract the listing pages already consume,
// with the detail-only fields explicitly emptied instead of fetched.
function toPublicCardArticle(
  row: ArticleCardRowWithRelations,
  languageCode: string,
): PublicArticle | null {
  const translation =
    row.article_translations.find((t) => t.language_code === languageCode) ??
    row.article_translations[0]
  if (!translation) {
    return null
  }
  // article_media_one_cover_idx (migration 0013) guarantees a single cover per
  // article, so this lookup stays deterministic. Gallery rows are not read here:
  // PostgREST cannot filter an embedded to-many relation by role without an
  // inner join that would drop cover-less articles, so the wire may still carry
  // them while the card document never exposes them.
  const coverLink = (row.article_media ?? []).find((m) => m.role === 'cover')
  const videoLink = (row.article_media ?? []).find((m) => m.role === 'video')
  return {
    id: row.id,
    slug: translation.slug,
    title: translation.title,
    excerpt: translation.excerpt,
    // Not fetched by the lean card projection (see ArticleCardRowWithRelations),
    // so the detail-only SEO fields are emptied like body below.
    seoTitle: null,
    metaDescription: null,
    body: null,
    publishedAt: row.published_at ?? '',
    featured: row.featured,
    pinned: row.pinned,
    pinPriority: row.pin_priority,
    readingTimeMinutes: row.reading_time_minutes,
    category: toCardCategory(row, languageCode),
    author: toCardAuthor(row, languageCode),
    tags: [],
    cover: coverLink?.media
      ? {
          storagePath: coverLink.media.storage_path,
          bucket: coverLink.media.bucket,
          alt: coverLink.media.alt_text,
        }
      : null,
    gallery: [],
    video: toCardVideo(row.video_url, videoLink),
    software: null,
    affiliateLinkId: null,
    // Kept null for the same reason as the full mapper: download_links has no
    // public SELECT policy. Download/software UI lives on the article page,
    // which reads through get_published_article_by_slug.
    downloadLink: null,
  }
}

export async function getPublishedArticles(
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicArticle[]> {
  const { data, error } = await supabase
    .from('articles')
    .select(articleSelect)
    .eq('status', 'published')
    .eq('article_translations.status', 'completed')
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

export interface PublishedArticlesPageResult {
  items: PublicArticle[]
  total: number
}

// PostgREST answers 416 / PGRST103 when the requested offset is past the last
// row (a deep ?page= link, or a page whose articles were unpublished).
function isRangeNotSatisfiable(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const { code, status } = error as { code?: string; status?: number }
  return code === 'PGRST103' || status === 416
}

// Paginated variant of getPublishedArticles. `page` is 1-based. Uses
// PostgREST range + count('exact') so one round-trip returns both the page and
// the total count needed for the pagination control. The rows feed ArticleCard
// only, so they are read through the lean articleCardSelect rather than the
// full articleSelect.
export async function getPublishedArticlesPage(
  languageCode: string,
  page: number,
  pageSize: number,
): Promise<PublishedArticlesPageResult> {
  const safePage = Math.max(1, page)
  const safePageSize = Math.max(1, pageSize)
  const from = (safePage - 1) * safePageSize
  const to = from + safePageSize - 1
  const { data, error, count } = await supabase
    .from('articles')
    .select(articleCardSelect, { count: 'exact' })
    .eq('status', 'published')
    .eq('article_translations.status', 'completed')
    .eq('article_translations.language_code', languageCode)
    .order('published_at', { ascending: false })
    .range(from, to)

  if (error) {
    if (!isRangeNotSatisfiable(error)) {
      throw error
    }
    // The row page is unsatisfiable, but callers still need the total to clamp
    // the page number. Ask for the same filtered set with `head`, which
    // returns the count only (and no body).
    const { count: total, error: countError } = await supabase
      .from('articles')
      .select(articleCardSelect, { count: 'exact', head: true })
      .eq('status', 'published')
      .eq('article_translations.status', 'completed')
      .eq('article_translations.language_code', languageCode)
    if (countError) {
      throw countError
    }
    return { items: [], total: total ?? 0 }
  }

  const rows = (data ?? []) as unknown as ArticleCardRowWithRelations[]
  const items = rows
    .map((row) => toPublicCardArticle(row, languageCode))
    .filter((article): article is PublicArticle => article !== null)
  return { items, total: count ?? items.length }
}

export async function getPublishedArticleBySlug(
  slug: string,
  languageCode: LanguageCode = DEFAULT_LANGUAGE,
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
  const { data: galleryRows, error: galleryError } = await supabase
    .from('article_media')
    .select('media!inner ( storage_path, bucket, alt_text ), sort_order')
    .eq('article_id', data.id as string)
    .eq('role', 'gallery')
    .order('sort_order', { ascending: true })
  if (galleryError) {
    throw galleryError
  }
  const mappedGallery = ((galleryRows ?? []) as unknown[]).map((r) => {
    const row = r as {
      media?:
        | { storage_path: string; bucket: string; alt_text: string | null }
        | { storage_path: string; bucket: string; alt_text: string | null }[]
      sort_order?: number | null
    }
    const media = Array.isArray(row.media) ? row.media[0] : row.media
    return {
      storage_path: media?.storage_path ?? '',
      bucket: media?.bucket ?? '',
      alt_text: media?.alt_text ?? null,
      sort_order: row.sort_order ?? 0,
    }
  })
  return mapRpcArticle(data, languageCode, mappedGallery)
}

// Maps the JSONB document returned by get_published_article_by_slug into the
// same PublicArticle shape produced by the relational queries.
function mapRpcArticle(
  doc: {
    id: string
    featured: boolean
    published_at: string | null
    reading_time_minutes: number | null
    affiliate_link_id: string | null
    download_link: { id: string; slug: string } | null
    translation: {
      language_code: string
      title: string
      slug: string
      excerpt: string | null
      body: string | null
      // Emitted by the RPC since migration 0037 (seo keys under `translation`);
      // restored here so the runtime <head> can use them (they were previously
      // dropped at this mapping step even though the wire carried them).
      seo_title?: string | null
      meta_description?: string | null
    } | null
    author: {
      id: string | null
      slug: string | null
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
  galleryRows?: { storage_path: string; bucket: string; alt_text: string | null; sort_order: number }[],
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
    seoTitle: translation.seo_title ?? null,
    metaDescription: translation.meta_description ?? null,
    body: translation.body,
    publishedAt: doc.published_at ?? '',
    featured: doc.featured,
    pinned: false,
    pinPriority: 0,
    readingTimeMinutes: doc.reading_time_minutes,
    category: doc.category
      ? { id: '', slug: doc.category.slug, name: doc.category.name, description: doc.category.description }
      : null,
    author: doc.author
      ? {
          id: doc.author.id ?? '',
          slug: doc.author.slug ?? '',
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
    affiliateLinkId: doc.affiliate_link_id ?? null,
    downloadLink: doc.download_link ?? null,
    gallery: (galleryRows ?? [])
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((g) =>
        g.bucket && g.storage_path
          ? { storagePath: g.storage_path, bucket: g.bucket, alt: g.alt_text }
          : null,
      )
      .filter((g): g is { storagePath: string; bucket: string; alt: string | null } => g !== null),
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

// Feeds the homepage "مختارات التحرير" rail through ArticleCard, so it uses the
// lean articleCardSelect. The unbounded window is a separate known issue and is
// deliberately left as-is in this phase.
export async function getFeaturedArticles(
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicArticle[]> {
  const { data, error } = await supabase
    .from('articles')
    .select(articleCardSelect)
    .eq('status', 'published')
    .eq('featured', true)
    .eq('article_translations.status', 'completed')
    .eq('article_translations.language_code', languageCode)
    .order('published_at', { ascending: false })

  if (error) {
    throw error
  }

  const rows = (data ?? []) as unknown as ArticleCardRowWithRelations[]
  const articles = rows.map((row) => toPublicCardArticle(row, languageCode))
  return articles.filter(
    (article): article is PublicArticle => article !== null,
  )
}

// Pinned articles for the homepage section (migration 0087). Lower
// pin_priority renders first; ties fall back to the newest publication.
export async function getPinnedArticles(
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicArticle[]> {
  const { data, error } = await supabase
    .from('articles')
    .select(articleCardSelect)
    .eq('status', 'published')
    .eq('pinned', true)
    .eq('article_translations.status', 'completed')
    .eq('article_translations.language_code', languageCode)
    .order('pin_priority', { ascending: true })
    .order('published_at', { ascending: false })

  if (error) {
    throw error
  }

  const rows = (data ?? []) as unknown as ArticleCardRowWithRelations[]
  return rows
    .map((row) => toPublicCardArticle(row, languageCode))
    .filter((article): article is PublicArticle => article !== null)
}

// Homepage feed: same ordering/pagination as getPublishedArticlesPage, but
// pinned articles are excluded at the database level so the regular feed never
// duplicates the pinned section and the total count stays correct.
export async function getHomepageArticlesPage(
  languageCode: string,
  page: number,
  pageSize: number,
): Promise<PublishedArticlesPageResult> {
  const safePage = Math.max(1, page)
  const safePageSize = Math.max(1, pageSize)
  const from = (safePage - 1) * safePageSize
  const to = from + safePageSize - 1
  const { data, error, count } = await supabase
    .from('articles')
    .select(articleCardSelect, { count: 'exact' })
    .eq('status', 'published')
    .eq('pinned', false)
    .eq('article_translations.status', 'completed')
    .eq('article_translations.language_code', languageCode)
    .order('published_at', { ascending: false })
    .range(from, to)

  if (error) {
    if (!isRangeNotSatisfiable(error)) {
      throw error
    }
    const { count: total, error: countError } = await supabase
      .from('articles')
      .select(articleCardSelect, { count: 'exact', head: true })
      .eq('status', 'published')
      .eq('pinned', false)
      .eq('article_translations.status', 'completed')
      .eq('article_translations.language_code', languageCode)
    if (countError) {
      throw countError
    }
    return { items: [], total: total ?? 0 }
  }

  const rows = (data ?? []) as unknown as ArticleCardRowWithRelations[]
  const items = rows
    .map((row) => toPublicCardArticle(row, languageCode))
    .filter((article): article is PublicArticle => article !== null)
  return { items, total: count ?? items.length }
}

// Shape of the JSONB cards returned by the listing RPCs in migration 0052.
// Only the article-card fields consumed by the listing pages are included
// (no body, seo, video/software/download or non-cover media payload).
// `tags` and `video` are optional: the category/author/tag RPCs omit video and
// search omits tags, so both resolve to their empty defaults when absent.
interface RpcArticleCardDoc {
  id: string
  slug: string | null
  title: string | null
  excerpt: string | null
  publishedAt: string | null
  featured: boolean
  readingTimeMinutes: number | null
  category: {
    id: string
    slug: string
    name: string
    description: string | null
  } | null
  author: {
    id: string
    slug: string
    name: string
    avatarUrl: string | null
  } | null
  tags?: { id: string; slug: string; label: string }[]
  cover: {
    storagePath: string | null
    bucket: string | null
    alt: string | null
  } | null
  video?:
    | { kind: 'embed'; url: string }
    | { kind: 'upload'; storagePath: string | null; bucket: string | null }
    | null
}

// Maps the JSONB documents returned by the 0052 listing RPCs into the same
// PublicArticle shape used by the listing pages. body/video/software are null
// because article cards never render them; the pages only feed the result to
// mapPublicArticle -> ArticleCard.
function mapRpcArticleCards(data: RpcArticleCardDoc[]): PublicArticle[] {
  const docs = Array.isArray(data) ? data : []
  return docs.map((doc) => ({
    id: doc.id,
    slug: doc.slug ?? '',
    title: doc.title ?? '',
    excerpt: doc.excerpt ?? null,
    body: null,
    publishedAt: doc.publishedAt ?? '',
    featured: doc.featured,
    pinned: false,
    pinPriority: 0,
    readingTimeMinutes: doc.readingTimeMinutes ?? null,
    category: doc.category
      ? {
          id: doc.category.id,
          slug: doc.category.slug,
          name: doc.category.name,
          description: doc.category.description,
        }
      : null,
    author: doc.author
      ? {
          id: doc.author.id,
          slug: doc.author.slug,
          name: doc.author.name,
          bio: null,
          avatarUrl: doc.author.avatarUrl,
        }
      : null,
    tags: (doc.tags ?? []).map((tag) => ({
      id: tag.id,
      slug: tag.slug,
      label: tag.label,
    })),
    cover: doc.cover
      ? {
          storagePath: doc.cover.storagePath,
          bucket: doc.cover.bucket,
          alt: doc.cover.alt,
        }
      : null,
    gallery: [],
    // Only search supplies `video`; ArticleCard draws a play badge for it. The
    // category/author/tag RPCs omit the field, so they keep resolving to null.
    video: doc.video
      ? doc.video.kind === 'embed'
        ? { kind: 'embed', url: doc.video.url }
        : {
            kind: 'upload',
            storagePath: doc.video.storagePath ?? '',
            bucket: doc.video.bucket ?? '',
          }
      : null,
    software: null,
    affiliateLinkId: null,
    downloadLink: null,
  }))
}

export async function getPublishedArticlesByCategory(
  categorySlug: string,
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicArticle[]> {
  // Database-level card lookup via migration 0052. Resolves the localized
  // category slug through category_translations and returns only published
  // article cards in the requested language (avoids fetching the full corpus).
  const { data, error } = await supabase.rpc(
    'get_published_article_cards_by_category',
    { p_slug: categorySlug, p_lang: languageCode },
  )
  if (error) {
    throw error
  }
  return mapRpcArticleCards(data as RpcArticleCardDoc[])
}

export async function getPublishedArticlesByAuthor(
  authorSlug: string,
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicArticle[]> {
  // Database-level card lookup via migration 0052 (localized author slug).
  const { data, error } = await supabase.rpc(
    'get_published_article_cards_by_author',
    { p_slug: authorSlug, p_lang: languageCode },
  )
  if (error) {
    throw error
  }
  return mapRpcArticleCards(data as RpcArticleCardDoc[])
}

export async function getPublishedArticlesByTag(
  tagSlug: string,
  languageCode: string = DEFAULT_LANGUAGE,
): Promise<PublicArticle[]> {
  // Database-level card lookup via migration 0052 (localized tag slug). The
  // RPC uses EXISTS-based tag matching, so an article appears exactly once
  // even when several of its tags match the requested slug.
  const { data, error } = await supabase.rpc(
    'get_published_article_cards_by_tag',
    { p_slug: tagSlug, p_lang: languageCode },
  )
  if (error) {
    throw error
  }
  return mapRpcArticleCards(data as RpcArticleCardDoc[])
}

// Server-paginated listing cards (migration 0070). `page` is 1-based.
export interface ArticleCardsPageResult {
  items: PublicArticle[]
  total: number
}

// Shared implementation for the category / author / tag listing pages. The
// browser asks for one page; Postgres filters, counts and windows the article
// rows before any JSON is built, and returns only that page plus the full match
// count. This replaces the previous pattern where the RPC aggregated every
// matching card into one JSONB array and the browser sliced it to PAGE_SIZE.
//
// The 0070 payloads deliberately omit `tags` and `video`, which these listing
// cards do not render; mapRpcArticleCards already tolerates both being absent.
async function getPublishedArticleCardsPage(
  rpcName: string,
  slug: string,
  languageCode: string,
  page: number,
  pageSize: number,
): Promise<ArticleCardsPageResult> {
  const safePage = Math.max(1, page)
  const safePageSize = Math.max(1, pageSize)
  const { data, error } = await supabase.rpc(rpcName, {
    p_slug: slug,
    p_lang: languageCode,
    p_limit: safePageSize,
    p_offset: (safePage - 1) * safePageSize,
  })

  if (error) {
    throw error
  }

  const payload = (data ?? {}) as {
    items?: RpcArticleCardDoc[]
    total?: number
  }
  const items = mapRpcArticleCards(payload.items ?? [])
  return {
    items,
    total: typeof payload.total === 'number' ? payload.total : items.length,
  }
}

export async function getPublishedArticlesByCategoryPage(
  slug: string,
  languageCode: string = DEFAULT_LANGUAGE,
  page: number,
  pageSize: number,
): Promise<ArticleCardsPageResult> {
  return getPublishedArticleCardsPage(
    'get_published_article_cards_page_by_category',
    slug,
    languageCode,
    page,
    pageSize,
  )
}

export async function getPublishedArticlesByAuthorPage(
  slug: string,
  languageCode: string = DEFAULT_LANGUAGE,
  page: number,
  pageSize: number,
): Promise<ArticleCardsPageResult> {
  return getPublishedArticleCardsPage(
    'get_published_article_cards_page_by_author',
    slug,
    languageCode,
    page,
    pageSize,
  )
}

export async function getPublishedArticlesByTagPage(
  slug: string,
  languageCode: string = DEFAULT_LANGUAGE,
  page: number,
  pageSize: number,
): Promise<ArticleCardsPageResult> {
  return getPublishedArticleCardsPage(
    'get_published_article_cards_page_by_tag',
    slug,
    languageCode,
    page,
    pageSize,
  )
}

export interface PublishedArticleSearchResult {
  items: PublicArticle[]
  total: number
}

// Public search, filtered and windowed in Postgres (migration 0069). Replaces
// the previous "download every published article, then filter in JS" path: the
// four searchable fields (translation title, translation excerpt, category
// name, tag label) are matched server-side with the same substring semantics,
// and only the requested page of lean cards comes back. `page` is 1-based.
// `total` is the exact match count for the query rather than the page length,
// so the result counter and the pagination control need no second request.
export async function searchPublishedArticles(
  query: string,
  languageCode: string = DEFAULT_LANGUAGE,
  page: number,
  pageSize: number,
): Promise<PublishedArticleSearchResult> {
  const safePage = Math.max(1, page)
  const safePageSize = Math.max(1, pageSize)
  const { data, error } = await supabase.rpc('search_published_articles', {
    p_query: query,
    p_lang: languageCode,
    p_limit: safePageSize,
    p_offset: (safePage - 1) * safePageSize,
  })

  if (error) {
    throw error
  }

  const payload = (data ?? {}) as {
    items?: RpcArticleCardDoc[]
    total?: number
  }
  const items = mapRpcArticleCards(payload.items ?? [])
  return {
    items,
    total: typeof payload.total === 'number' ? payload.total : items.length,
  }
}

export interface ArticleTranslationAlternate {
  languageCode: LanguageCode
  slug: string
}

// Returns the language/slug pairs of all *completed* translations for one
// article, used to render hreflang alternates and the language switcher.
// Incomplete machine translations are excluded so we never advertise content
// that is not ready.
export async function getArticleTranslationAlternates(
  articleId: string,
): Promise<ArticleTranslationAlternate[]> {
  const { data, error } = await supabase
    .from('article_translations')
    .select('language_code, slug')
    .eq('article_id', articleId)
    .eq('status', 'completed')
  if (error) {
    throw error
  }
  const rows = (data ?? []) as { language_code: string; slug: string }[]
  return rows
    .filter((r): r is { language_code: LanguageCode; slug: string } =>
      isSupportedLanguage(r.language_code),
    )
    .map((r) => ({ languageCode: r.language_code, slug: r.slug }))
}
