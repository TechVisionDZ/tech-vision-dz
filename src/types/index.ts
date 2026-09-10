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
  coverImage: string
  category: Category
  author: Author
  publishedAt: string
  tags: string[]
  tagLinks?: ArticleTagLink[]
  readingTimeMinutes: number
  viewsCount?: number
  featured?: boolean
  trending?: boolean
  content: string[]
  hero?: boolean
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
}
