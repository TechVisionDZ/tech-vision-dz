import type { Article, ArticleSoftware } from '../../../types'
import type { EditorFormState, EditorTranslation, LanguageOption } from './types'
import { DEFAULT_LANGUAGE } from '../../../lib/locale'

const COVER_IMAGE_BASE = 'https://picsum.photos/seed'

// Pick which translation to show in the preview: the currently selected
// language, falling back to the source (primary) language, then to the first
// translation that has a title.
export function selectPreviewTranslation(
  translations: EditorTranslation[],
  selectedLanguage: string,
): EditorTranslation | null {
  const byCode = new Map(
    translations.map((t) => [t.language_code, t]),
  )
  const chosen =
    byCode.get(selectedLanguage) ??
    byCode.get(DEFAULT_LANGUAGE) ??
    translations.find((t) => t.title.trim().length > 0)
  if (!chosen || chosen.title.trim().length === 0) {
    return null
  }
  return chosen
}

export interface PreviewContext {
  authorName?: string
  authorSlug?: string
  categoryName?: string
  categorySlug?: string
  tags: string[]
  articleId: string
  publishedAt?: string
  readingTimeMinutes: number
  coverUrl?: string
  video?: Article['video']
  software?: ArticleSoftware | null
  affiliateLinkId?: string | null
  downloadLink?: { id: string; slug: string } | null
}

export function buildPreviewArticle(
  state: EditorFormState,
  languages: LanguageOption[],
  selectedLanguage: string,
  context: PreviewContext,
): Article | null {
  void languages
  const translation = selectPreviewTranslation(
    state.translations,
    selectedLanguage,
  )
  if (!translation) {
    return null
  }

  const content = (translation.body ?? '')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((line) => line.length > 0)

  return {
    id: context.articleId || 'preview',
    slug: translation.slug || 'preview',
    title: translation.title,
    excerpt: translation.excerpt.trim() || '',
    coverImage:
      context.coverUrl ??
      `${COVER_IMAGE_BASE}/${context.articleId || 'preview'}/1200/800`,
    category: {
      slug: context.categorySlug || '',
      name: context.categoryName || '',
      description: '',
    },
    author: {
      slug: context.authorSlug || '',
      name: context.authorName || '',
      role: '',
      bio: '',
    },
    publishedAt: context.publishedAt ?? new Date().toISOString(),
    tags: context.tags,
    readingTimeMinutes: context.readingTimeMinutes,
    featured: state.featured,
    trending: false,
    hero: false,
    content,
    video: context.video ?? null,
    software: context.software ?? null,
    affiliateLinkId: context.affiliateLinkId ?? null,
    downloadLink: context.downloadLink ?? null,
  }
}
