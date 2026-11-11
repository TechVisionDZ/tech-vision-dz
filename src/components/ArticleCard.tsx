import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Article } from '../types'
import { onCoverImageError } from '../lib/coverPlaceholder'
import {
  CARD_IMAGE_SRCSET_WIDTHS,
  buildImageSrcSet,
} from '../lib/responsiveImage'
import { getPublicMediaUrl } from '../lib/supabase/storage'
import { SaveButton } from './SaveButton'

type ArticleCardVariant =
  | 'default'
  | 'horizontal'
  | 'featured'
  | 'compact'
  | 'text'
  | 'standard-wide'

interface ArticleCardProps {
  article: Article
  variant?: ArticleCardVariant
  /** Above-the-fold card: its cover becomes the LCP candidate. */
  priority?: boolean
  /**
   * Heading level for the card title. Cards are H3 by default because they sit
   * under a section H2; the home hero lead is promoted to H2 so the page never
   * jumps from its H1 to an H3 before any H2.
   */
  headingLevel?: 2 | 3
}

// Intrinsic ratio of every card media box (`.article-card__media` is 16 / 9).
const CARD_IMAGE_WIDTH = 640
const CARD_IMAGE_HEIGHT = 360

// Approximate rendered width per variant, so the browser can pick a derivative
// instead of downloading the largest candidate on every phone.
const CARD_SIZES: Record<ArticleCardVariant, string> = {
  featured: '(min-width: 64rem) 640px, 100vw',
  'standard-wide': '(min-width: 64rem) 780px, 100vw',
  default: '(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw',
  horizontal: '(min-width: 64rem) 240px, 40vw',
  compact: '(min-width: 64rem) 160px, 40vw',
  text: '1px',
}

function youtubeThumbnailUrl(url: string): string | null {
  try {
    const parsed = new URL(url)
    let id: string | null = null
    if (parsed.hostname === 'youtu.be') {
      id = parsed.pathname.slice(1).split('/')[0] || null
    } else if (parsed.hostname === 'youtube.com' || parsed.hostname.endsWith('.youtube.com')) {
      id = parsed.searchParams.get('v')
    }
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null
  } catch {
    return null
  }
}

type ArticleVideoData = NonNullable<Article['video']>
type EmbedVideo = Extract<ArticleVideoData, { kind: 'embed' }>

interface CardImageProps {
  article: Article
  titleAlt: string
  sizes: string
  priority: boolean
}

function ArticleCardImage({ article, titleAlt, sizes, priority }: CardImageProps) {
  const srcSet = buildImageSrcSet(article.coverImage, CARD_IMAGE_SRCSET_WIDTHS)
  return (
    <img
      src={article.coverImage}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={titleAlt}
      width={CARD_IMAGE_WIDTH}
      height={CARD_IMAGE_HEIGHT}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      onError={(e) => onCoverImageError(e, article.slug)}
      className="article-card__image"
    />
  )
}

function ArticleMedia({
  article,
  sizes,
  priority,
}: {
  article: Article
  sizes: string
  priority: boolean
}) {
  const titleAlt = article.title || article.excerpt || 'صورة المقال'
  const video = article.video
  const fallback = (
    <ArticleCardImage
      article={article}
      titleAlt={titleAlt}
      sizes={sizes}
      priority={priority}
    />
  )

  if (video) {
    if (video.kind === 'upload') {
      // Resolving the URL keeps the existing "no usable source -> plain cover"
      // behaviour, but the file itself is never fetched from a feed card: the
      // inline autoPlay/loop <video> used to start streaming the Supabase
      // object for every card in view. Playback happens on the article page.
      if (!getPublicMediaUrl(video.bucket, video.storagePath)) {
        return fallback
      }
      return (
        <ArticleVideoThumb
          thumb={article.coverImage}
          article={article}
          titleAlt={titleAlt}
          sizes={sizes}
          priority={priority}
        />
      )
    }
    return (
      <ArticleVideoEmbed
        video={video}
        article={article}
        titleAlt={titleAlt}
        sizes={sizes}
        priority={priority}
      />
    )
  }

  return fallback
}

function ArticleVideoEmbed({
  video,
  article,
  titleAlt,
  sizes,
  priority,
}: {
  video: EmbedVideo
  article: Article
  titleAlt: string
  sizes: string
  priority: boolean
}) {
  const thumb = youtubeThumbnailUrl(video.url)
  return (
    <ArticleVideoThumb
      thumb={thumb ?? article.coverImage}
      article={article}
      titleAlt={titleAlt}
      sizes={sizes}
      priority={priority}
    />
  )
}

function ArticleVideoThumb({
  thumb,
  article,
  titleAlt,
  sizes,
  priority,
}: CardImageProps & { thumb: string }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <ArticleCardImage
        article={article}
        titleAlt={titleAlt}
        sizes={sizes}
        priority={priority}
      />
    )
  }

  return (
    <>
      <img
        src={thumb}
        alt={titleAlt}
        width={CARD_IMAGE_WIDTH}
        height={CARD_IMAGE_HEIGHT}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        onError={() => setFailed(true)}
        className="article-card__image"
      />
      <span className="article-card__play-icon" aria-hidden="true">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
    </>
  )
}

export function ArticleCard({
  article,
  variant = 'default',
  priority = false,
  headingLevel = 3,
}: ArticleCardProps) {
  const textOnly = variant === 'text'
  const titleAlt = article.title || article.excerpt || 'صورة المقال'
  const sizes = CARD_SIZES[variant]
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  // Canonical/prerendered article URLs end with a slash; linking to the
  // no-slash form made every card click a directory-index redirect.
  const articleHref = `/article/${article.slug}/`

  if (textOnly) {
    return (
      <article className="article-card article-card--text">
        <Link to={articleHref} className="article-card__text-link">
          <span className="article-card__category">
            {article.category.name}
          </span>
          <Heading className="article-card__title">
            {article.title}
          </Heading>
        </Link>
        <ArticleMeta article={article} compact />
      </article>
    )
  }

  const media = (
    <ArticleMedia article={article} sizes={sizes} priority={priority} />
  )

  return (
    <article className="article-card" data-variant={variant}>
      {variant === 'featured' || variant === 'standard-wide' ? (
        <>
          <Link
            to={articleHref}
            className="article-card__media"
            aria-label={titleAlt}
          >
            {media}
          </Link>
          <div className="article-card__body">
            <span className="article-card__category">
              {article.category.name}
            </span>
            <Heading className="article-card__title">
              <Link to={articleHref}>{article.title}</Link>
            </Heading>
            <p className="article-card__excerpt">{article.excerpt}</p>
            <ArticleMeta article={article} />
          </div>
        </>
      ) : (
        <>
          <Link
            to={articleHref}
            className="article-card__media"
            aria-label={titleAlt}
          >
            {media}
          </Link>
          <div className="article-card__body">
            <span className="article-card__category">
              {article.category.name}
            </span>
            <Heading className="article-card__title">
              <Link to={articleHref}>{article.title}</Link>
            </Heading>
            <ArticleMeta article={article} compact={variant === 'compact'} />
          </div>
        </>
      )}
    </article>
  )
}

function ArticleMeta({
  article,
  compact = false,
}: {
  article: Article
  compact?: boolean
}) {
  // Publication date is intentionally absent: it is admin/SEO data, not
  // visitor-facing article information.
  return (
    <div className="article-card__meta">
      <Link
        className="article-card__author"
        to={`/author/${article.author.slug}`}
      >
        {article.author.name}
      </Link>
      {!compact && (
        <>
          <span aria-hidden="true">·</span>
          <span>{article.readingTimeMinutes} دقائق قراءة</span>
        </>
      )}
      {!compact && (
        <SaveButton articleId={article.id} className="save-btn--inline" />
      )}
    </div>
  )
}
