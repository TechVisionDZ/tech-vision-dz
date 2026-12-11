// Hand-authored database row types matching the actual migrations (0001-0019).
// These mirror the real columns exactly — nothing invented. If/when the
// `supabase gen types` output becomes available, this file can be replaced by
// the generated `Database` type without changing the query layer contracts.

export interface LanguageRow {
  code: string
  name: string
  native_name: string
  is_rtl: boolean
  is_primary: boolean
  is_active: boolean
  sort_order: number
}

// Public-surface projection of public.articles. Internal/admin columns are
// deliberately absent: `views_count` (audience statistics) and `scheduled_for`
// (publish scheduling) are not granted to the anon role by migration 0068 and
// are declared by AdminArticleRow in src/admin/lib/adminQueries.ts instead.
// `published_at` stays public because it drives feed ordering, the sitemap, the
// OG generator and the NewsArticle `datePublished` JSON-LD.
export interface ArticleRow {
  id: string
  status: 'draft' | 'published' | 'archived'
  author_id: string
  category_id: string | null
  featured: boolean
  pinned: boolean
  pin_priority: number
  published_at: string | null
  reading_time_minutes: number | null
  affiliate_link_id: string | null
  download_link_id: string | null
}

export type AffiliateProgramType = 'affiliate' | 'referral' | 'cpa'
export type AffiliateStatus = 'active' | 'paused' | 'archived'

export interface AffiliateProgramRow {
  id: string
  name: string
  network: string | null
  type: AffiliateProgramType
  status: AffiliateStatus
  website_url: string
  description: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface AffiliateLinkRow {
  id: string
  program_id: string
  name: string
  slug: string
  destination_url: string
  status: AffiliateStatus
  created_at: string
  updated_at: string
}

export interface AffiliateClickRow {
  id: string
  affiliate_link_id: string
  article_id: string | null
  created_at: string
}

export type DownloadStatus = 'active' | 'paused' | 'archived'

export interface DownloadLinkRow {
  id: string
  name: string
  slug: string
  destination_url: string
  status: DownloadStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface DownloadClickRow {
  id: string
  download_link_id: string
  article_id: string | null
  created_at: string
}

export interface AppDownloadStatRow {
  app_key: string
  download_count: number
  updated_at: string
}

export interface ArticleTranslationRow {
  article_id: string
  language_code: string
  title: string
  slug: string
  excerpt: string | null
  body: string | null
  seo_title: string | null
  meta_description: string | null
  keywords: string | null
  status?: 'pending' | 'translating' | 'completed' | 'failed' | 'outdated'
  provider?: string | null
  model?: string | null
  source_content_hash?: string | null
  is_machine_generated?: boolean | null
  error_message?: string | null
  translated_at?: string | null
  last_attempt_at?: string | null
  attempts_count?: number | null
}

export interface AuthorRow {
  id: string
  profile_id: string | null
  slug: string
  avatar_url: string | null
  is_active: boolean
}

export interface AuthorTranslationRow {
  author_id: string
  language_code: string
  display_name: string
  bio: string | null
  seo_title: string | null
  meta_description: string | null
  slug: string
}

export interface CategoryRow {
  id: string
  slug: string | null
  parent_id: string | null
  sort_order: number
  is_active: boolean
}

export interface CategoryTranslationRow {
  category_id: string
  language_code: string
  name: string
  slug: string
  description: string | null
  seo_title: string | null
  meta_description: string | null
}

export interface TagRow {
  id: string
  slug: string
  sort_order: number
  is_active: boolean
}

export interface TagTranslationRow {
  tag_id: string
  language_code: string
  label: string
  slug: string
}

export interface MediaRow {
  id: string
  type: 'image' | 'video' | 'file'
  original_name: string | null
  mime_type: string | null
  extension: string | null
  width: number | null
  height: number | null
  duration_seconds: number | null
  size_bytes: number | null
  storage_path: string | null
  bucket: string | null
  alt_text: string | null
  uploaded_by: string | null
}

export interface ArticleMediaRow {
  article_id: string
  media_id: string
  role: 'cover' | 'inline' | 'gallery' | 'video' | 'download' | 'attachment'
  sort_order: number
  caption: string | null
}

// ---- Public (read) composed shapes returned by the query layer --------------

export interface PublicCategory {
  id: string
  slug: string
  name: string
  description: string | null
}

export interface PublicAuthor {
  id: string
  slug: string
  name: string
  bio: string | null
  avatarUrl: string | null
}

export interface PublicTag {
  id: string
  slug: string
  label: string
}

export interface PublicArticleVideoEmbed {
  kind: 'embed'
  url: string
  // Optional CMS-provided still; outranks the cover for listing previews.
  thumbnail?: string | null
}

export interface PublicArticleVideoUpload {
  kind: 'upload'
  storagePath: string
  bucket: string
  thumbnail?: string | null
}

export type PublicArticleVideo = PublicArticleVideoEmbed | PublicArticleVideoUpload

export interface PublicArticleSoftware {
  name: string
  version: string | null
  downloadUrl: string | null
  downloadFile: { storagePath: string; bucket: string } | null
}

// The document every public article read returns. Contains public content and
// SEO/system metadata only: view statistics are internal and never reach this
// shape (see migration 0068).
export interface PublicArticle {
  id: string
  slug: string
  title: string
  excerpt: string | null
  body: string | null
  // Per-translation SEO fields (article_translations.seo_title/meta_description).
  // Optional because the card projection deliberately does not fetch them (see
  // toPublicCardArticle) and pre-existing fixtures omit them; the detail path
  // (RPC + relational) always populates them.
  seoTitle?: string | null
  metaDescription?: string | null
  publishedAt: string
  featured: boolean
  pinned?: boolean
  pinPriority?: number
  readingTimeMinutes: number | null
  category: PublicCategory | null
  author: PublicAuthor | null
  tags: PublicTag[]
  cover: {
    storagePath: string | null
    bucket: string | null
    alt: string | null
  } | null
  gallery: { storagePath: string; bucket: string; alt: string | null }[]
  video?: PublicArticleVideo | null
  software?: PublicArticleSoftware | null
  affiliateLinkId: string | null
  downloadLink: { id: string; slug: string } | null
}

// Raw PostgREST nested join shapes (transient, used only to map to the public
// shapes above).
export interface ArticleRowWithRelations extends ArticleRow {
  video_url: string | null
  software_name: string | null
  software_version: string | null
  download_url: string | null
  article_translations: ArticleTranslationRow[]
  authors: (AuthorRow & { author_translations: AuthorTranslationRow[] }) | null
  categories:
    | (CategoryRow & { category_translations: CategoryTranslationRow[] })
    | null
  article_tags: {
    tags: (TagRow & { tag_translations: TagTranslationRow[] }) | null
  }[]
  article_media: (ArticleMediaRow & { media: MediaRow | null })[]
}

// Raw row shape for the lean article-card projection (articleCardSelect).
// Declared with Pick<...> so it mirrors exactly the columns that projection
// asks for: no body/SEO translation fields, no tag relation, and no
// download/software/affiliate columns. Anything absent here is genuinely not
// fetched, so the compiler catches a card mapper reaching for a removed field.
export interface ArticleCardRowWithRelations {
  id: string
  featured: boolean
  pinned: boolean
  pin_priority: number
  published_at: string | null
  reading_time_minutes: number | null
  video_url: string | null
  article_translations: Pick<
    ArticleTranslationRow,
    'language_code' | 'title' | 'slug' | 'excerpt'
  >[]
  authors: (Pick<AuthorRow, 'id' | 'slug' | 'avatar_url'> & {
    author_translations: Pick<
      AuthorTranslationRow,
      'language_code' | 'display_name' | 'slug'
    >[]
  }) | null
  categories: (Pick<CategoryRow, 'id'> & {
    category_translations: Pick<
      CategoryTranslationRow,
      'language_code' | 'name' | 'slug'
    >[]
  }) | null
  article_media: (Pick<ArticleMediaRow, 'role'> & {
    media: Pick<MediaRow, 'storage_path' | 'bucket' | 'alt_text'> | null
  })[]
}

export interface CategoryRowWithRelations extends CategoryRow {
  category_translations: CategoryTranslationRow[]
}

export interface AuthorRowWithRelations extends AuthorRow {
  author_translations: AuthorTranslationRow[]
}

export interface ProfileRow {
  id: string
  display_name: string | null
  email: string | null
  avatar_url: string | null
  preferred_language: string | null
  gender: 'male' | 'female' | 'prefer_not_to_say' | null
  country_code: string | null
  date_of_birth: string | null
  account_status: 'active' | 'pending_deletion'
  deletion_requested_at: string | null
  deletion_scheduled_for: string | null
  registration_completed_at: string | null
  created_at: string
  updated_at: string
}

export interface CommentRow {
  id: string
  article_id: string
  author_id: string
  parent_id: string | null
  body: string
  status: 'pending' | 'approved' | 'rejected' | 'deleted'
  moderated_by: string | null
  moderated_at: string | null
  created_at: string
  updated_at: string
}

export interface AuditLogRow {
  id: string
  actor_id: string | null
  action: string
  table_name: string
  row_id: string | null
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  created_at: string
}

export interface TagRowWithRelations extends TagRow {
  tag_translations: TagTranslationRow[]
}

export type SocialPlatform =
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'telegram'
  | 'threads'
  | 'x'
  | 'whatsapp'
  | 'discord'
  | 'github'
  | 'linkedin'
  | 'viber'
  | '1tik'
  | 'wesh'
  | 'snapchat'
  | 'reddit'
  | 'vk'
  | 'okru'
  | 'weibo'
  | 'rednote'
  | 'imo'
  | 'bluesky'
  | 'linktree'

export interface SiteSettingsRow {
  id: string
  site_name: string
  tagline: string | null
  description: string | null
  default_language: string
  logo_path: string
  logo_dark_path: string
  about_content: string | null
  contact_content: string | null
}

export interface SocialLinkRow {
  id: string
  platform: SocialPlatform
  url: string
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface NewsletterSubscriberRow {
  id: string
  email: string
  is_active: boolean
  subscribed_at: string
  updated_at: string
  unsubscribed_at: string | null
}

// Public (read) composed shapes returned by the query layer.
export interface PublicSiteSettings {
  site_name: string
  tagline: string | null
  description: string | null
  default_language: string
  logo_path: string
  logo_dark_path: string
  about_content: string | null
  contact_content: string | null
}

export interface PublicSocialLink {
  id: string
  platform: SocialPlatform
  url: string
  sort_order: number
}
