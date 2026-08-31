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

export interface Article {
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
}
