import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Article } from '../types'
import { formatDate } from '../lib/format'
import { onCoverImageError } from '../lib/coverPlaceholder'
import { getPublicMediaUrl } from '../lib/supabase/storage'
import { SaveButton } from './SaveButton'

interface ArticleCardProps {
  article: Article
  variant?: 'default' | 'horizontal' | 'featured' | 'compact' | 'text' | 'standard-wide'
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

function ArticleMedia({ article }: { article: Article }) {
  const titleAlt = article.title || article.excerpt || 'صورة المقال'
  const video = article.video

  if (video) {
    if (video.kind === 'upload') {
      return (
        <ArticleVideoPlayer
          src={getPublicMediaUrl(video.bucket, video.storagePath)}
          poster={article.coverImage}
          article={article}
          titleAlt={titleAlt}
        />
      )
    }
    return <ArticleVideoEmbed video={video} article={article} titleAlt={titleAlt} />
  }

  return (
    <img
      src={article.coverImage}
      alt={titleAlt}
      loading="lazy"
      onError={(e) => onCoverImageError(e, article.slug)}
      className="article-card__image"
    />
  )
}

function ArticleVideoPlayer({
  src,
  poster,
  article,
  titleAlt,
}: {
  src: string | null
  poster: string
  article: Article
  titleAlt: string
}) {
  const [failed, setFailed] = useState(false)

  if (failed || !src) {
    return (
      <img
        src={article.coverImage}
        alt={titleAlt}
        loading="lazy"
        onError={(e) => onCoverImageError(e, article.slug)}
        className="article-card__image"
      />
    )
  }

  return (
    <video
      autoPlay
      muted
      playsInline
      loop
      preload="metadata"
      poster={poster}
      className="article-card__video"
      onError={() => setFailed(true)}
    >
      <source src={src} />
    </video>
  )
}

function ArticleVideoEmbed({
  video,
  article,
  titleAlt,
}: {
  video: EmbedVideo
  article: Article
  titleAlt: string
}) {
  const thumb = youtubeThumbnailUrl(video.url)
  if (!thumb) {
    return (
      <ArticleVideoPlayer
        src={video.url}
        poster={article.coverImage}
        article={article}
        titleAlt={titleAlt}
      />
    )
  }
  return <ArticleVideoThumb thumb={thumb} article={article} titleAlt={titleAlt} />
}

function ArticleVideoThumb({
  thumb,
  article,
  titleAlt,
}: {
  thumb: string
  article: Article
  titleAlt: string
}) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <img
        src={article.coverImage}
        alt={titleAlt}
        loading="lazy"
        onError={(e) => onCoverImageError(e, article.slug)}
        className="article-card__image"
      />
    )
  }

  return (
    <>
      <img
        src={thumb}
        alt={titleAlt}
        loading="lazy"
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
}: ArticleCardProps) {
  const textOnly = variant === 'text'
  const titleAlt = article.title || article.excerpt || 'صورة المقال'

  if (textOnly) {
    return (
      <article className="article-card article-card--text">
        <Link to={`/article/${article.slug}`} className="article-card__text-link">
          <span className="article-card__category">
            {article.category.name}
          </span>
          <h3 className="article-card__title">
            {article.title}
          </h3>
        </Link>
        <ArticleMeta article={article} compact />
      </article>
    )
  }

  const media = <ArticleMedia article={article} />

  return (
    <article className="article-card" data-variant={variant}>
      {variant === 'featured' || variant === 'standard-wide' ? (
        <>
          <Link
            to={`/article/${article.slug}`}
            className="article-card__media"
            aria-label={titleAlt}
          >
            {media}
          </Link>
          <div className="article-card__body">
            <span className="article-card__category">
              {article.category.name}
            </span>
            <h3 className="article-card__title">
              <Link to={`/article/${article.slug}`}>{article.title}</Link>
            </h3>
            <p className="article-card__excerpt">{article.excerpt}</p>
            <ArticleMeta article={article} />
          </div>
        </>
      ) : (
        <>
          <Link
            to={`/article/${article.slug}`}
            className="article-card__media"
            aria-label={titleAlt}
          >
            {media}
          </Link>
          <div className="article-card__body">
            <span className="article-card__category">
              {article.category.name}
            </span>
            <h3 className="article-card__title">
              <Link to={`/article/${article.slug}`}>{article.title}</Link>
            </h3>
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
  return (
    <div className="article-card__meta">
      <Link
        className="article-card__author"
        to={`/author/${article.author.slug}`}
      >
        {article.author.name}
      </Link>
      <span aria-hidden="true">·</span>
      <time dateTime={article.publishedAt}>
        {formatDate(article.publishedAt)}
      </time>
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
