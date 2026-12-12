import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Article } from '../types'
import { onCoverImageError } from '../lib/coverPlaceholder'
import {
  CARD_IMAGE_SRCSET_WIDTHS,
  buildImageSrcSet,
} from '../lib/responsiveImage'
import { videoThumbnailSources } from '../lib/videoThumbnail'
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
  /**
   * Cover shape. "circle" is only for compact horizontal cards, where a round
   * crop keeps the image readable; wide editorial cards keep the full frame so
   * technical details stay visible.
   */
  imageShape?: 'wide' | 'circle'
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

  if (video) {
    // An uploaded video only counts as a card video when its object resolves;
    // otherwise the card keeps the plain-cover rendering (and the mapper's
    // local placeholder if the article has no cover either). The file itself
    // is never requested from a listing: no <video>, no autoplay, no stream.
    if (video.kind === 'upload' && !getPublicMediaUrl(video.bucket, video.storagePath)) {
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
      <ArticleVideoThumb
        article={article}
        titleAlt={titleAlt}
        priority={priority}
      />
    )
  }

  return (
    <ArticleCardImage
      article={article}
      titleAlt={titleAlt}
      sizes={sizes}
      priority={priority}
    />
  )
}

// A video card shows a real still with decorative playback affordances. The
// source order comes from the shared `videoThumbnailSources` chain (explicit
// thumbnail -> editorial cover -> provider still -> local poster); each failed
// image advances one step, and the final local poster cannot fail, so the card
// never degrades into a broken or black rectangle.
function ArticleVideoThumb({
  article,
  titleAlt,
  priority,
}: Pick<CardImageProps, 'article' | 'titleAlt' | 'priority'>) {
  const sources = videoThumbnailSources(article)
  const [index, setIndex] = useState(0)
  const src = sources[Math.min(index, sources.length - 1)]

  return (
    <>
      <img
        src={src}
        alt={titleAlt}
        width={CARD_IMAGE_WIDTH}
        height={CARD_IMAGE_HEIGHT}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        onError={() =>
          setIndex((current) =>
            current + 1 < sources.length ? current + 1 : current,
          )
        }
        className="article-card__image"
      />
      <span className="article-card__play-icon" aria-hidden="true">
        <span className="article-card__play-badge">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M9 6.2v11.6L19 12z" />
          </svg>
        </span>
      </span>
      <span className="article-card__video-indicator" aria-hidden="true">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h6A2.5 2.5 0 0 1 15 6.5v11A2.5 2.5 0 0 1 12.5 20h-6A2.5 2.5 0 0 1 4 17.5zM16.5 9.6l4-2.3v9.4l-4-2.3z" />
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
  imageShape = 'wide',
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
        <div className="article-card__text-link">
          <Link
            className="article-card__category"
            to={`/category/${article.category.slug}`}
          >
            {article.category.name}
          </Link>
          <Heading className="article-card__title">
            <Link to={articleHref}>{article.title}</Link>
          </Heading>
        </div>
        <ArticleMeta article={article} compact />
      </article>
    )
  }

  const media = (
    <ArticleMedia article={article} sizes={sizes} priority={priority} />
  )

  return (
    <article
      className="article-card"
      data-variant={variant}
      data-image-shape={imageShape === 'circle' ? 'circle' : undefined}
    >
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
            <Link
              className="article-card__category"
              to={`/category/${article.category.slug}`}
            >
              {article.category.name}
            </Link>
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
            <Link
              className="article-card__category"
              to={`/category/${article.category.slug}`}
            >
              {article.category.name}
            </Link>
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
