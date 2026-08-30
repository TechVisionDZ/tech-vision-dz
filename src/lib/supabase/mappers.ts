import type { Article, Author, Category } from '../../types'
import type { PublicArticle, PublicAuthor, PublicCategory } from './types'
import { getPublicMediaUrl } from './storage'

const COVER_IMAGE_FALLBACK = 'https://picsum.photos/seed'

export function mapPublicCategory(category: PublicCategory): Category {
  return {
    slug: category.slug,
    name: category.name,
    description: category.description ?? '',
  }
}

export function mapPublicAuthor(author: PublicAuthor): Author {
  return {
    slug: author.slug,
    name: author.name,
    role: '',
    bio: author.bio ?? '',
  }
}

export function mapPublicArticle(article: PublicArticle): Article {
  const content = (article.body?.split(/\n+/).map((s) => s.trim()) ?? []).filter(
    (line) => line.length > 0,
  )
  const coverUrl =
    article.cover?.bucket && article.cover.storagePath
      ? getPublicMediaUrl(article.cover.bucket, article.cover.storagePath)
      : null
  const placeholder = `${COVER_IMAGE_FALLBACK}/${article.id}/1200/800`
  return {
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt ?? '',
    coverImage: coverUrl ?? placeholder,
    category: article.category
      ? mapPublicCategory(article.category)
      : { slug: '', name: '', description: '' },
    author: article.author
      ? mapPublicAuthor(article.author)
      : { slug: '', name: '', role: '', bio: '' },
    publishedAt: article.publishedAt,
    tags: article.tags.map((tag) => tag.label),
    tagLinks: article.tags.map((tag) => ({ slug: tag.slug, label: tag.label })),
    readingTimeMinutes: article.readingTimeMinutes ?? 0,
    featured: article.featured,
    trending: false,
    hero: false,
    content,
  }
}
