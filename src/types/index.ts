export interface Category {
  slug: string
  name: string
  description: string
}

export interface Author {
  slug: string
  name: string
  role: string
  bio: string
  avatarUrl?: string
}

export interface ArticleTagLink {
  slug: string
  label: string
}

export interface ArticleVideo {
  kind: 'embed'
  url: string
  // Optional still configured in the article metadata / CMS payload. When
  // present it outranks the editorial cover for the listing preview.
  thumbnail?: string | null
}

export interface ArticleSoftware {
  name: string
  version: string | null
  downloadUrl: string | null
  downloadFile: { storagePath: string; bucket: string } | null
}

export interface Article {
  id: string
  slug: string
  title: string
  excerpt: string
  // Per-translation SEO fields from article_translations (seo_title /
  // meta_description). Optional so pre-existing fixtures/consumers stay valid;
  // mapPublicArticle carries them through whenever the source has them.
  seoTitle?: string | null
  metaDescription?: string | null
  coverImage: string
  category: Category
  author: Author
  publishedAt: string
  tags: string[]
  tagLinks?: ArticleTagLink[]
  readingTimeMinutes: number
  featured?: boolean
  pinned?: boolean
  pinPriority?: number
  content: string[]
  gallery?: string[]
  video?: ArticleVideo | ArticleSoftwareVideoUpload | null
  software?: ArticleSoftware | null
  affiliateLinkId?: string | null
  downloadLink?: { id: string; slug: string } | null
}

export interface ArticleSoftwareVideoUpload {
  kind: 'upload'
  storagePath: string
  bucket: string
  thumbnail?: string | null
}
