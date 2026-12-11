import type { Article, Author, Category } from '../../types'
import type { PublicArticle, PublicAuthor, PublicCategory } from './types'
import { getPublicImageUrl } from './storage'
import { coverPlaceholderUrl } from '../coverPlaceholder'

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
    avatarUrl: author.avatarUrl ?? undefined,
  }
}

export function normalizeReadingTimeMinutes(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : 0
}

export function mapPublicArticle(article: PublicArticle): Article {
  const content = (article.body?.split(/\n+/).map((s) => s.trim()) ?? []).filter(
    (line) => line.length > 0,
  )
  const coverUrl =
    article.cover?.bucket && article.cover.storagePath
      ? getPublicImageUrl(article.cover.bucket, article.cover.storagePath)
      : null
  const placeholder = coverPlaceholderUrl(article.slug || article.id)
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt ?? '',
    seoTitle: article.seoTitle ?? null,
    metaDescription: article.metaDescription ?? null,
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
    readingTimeMinutes: normalizeReadingTimeMinutes(article.readingTimeMinutes),
    featured: article.featured,
    pinned: article.pinned,
    pinPriority: article.pinPriority,
    content,
    video: article.video
      ? article.video.kind === 'embed'
        ? {
            kind: 'embed',
            url: article.video.url,
            thumbnail: article.video.thumbnail ?? null,
          }
        : {
            kind: 'upload',
            storagePath: article.video.storagePath,
            bucket: article.video.bucket,
            thumbnail: article.video.thumbnail ?? null,
          }
      : null,
    software: article.software
      ? {
          name: article.software.name,
          version: article.software.version,
          downloadUrl: article.software.downloadUrl,
          downloadFile: article.software.downloadFile,
        }
      : null,
    affiliateLinkId: article.affiliateLinkId ?? null,
    downloadLink: article.downloadLink ?? null,
    gallery: (article.gallery ?? [])
      .map((g) => getPublicImageUrl(g.bucket, g.storagePath))
      .filter((url): url is string => url !== null),
  }
}
