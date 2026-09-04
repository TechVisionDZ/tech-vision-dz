import { Link } from 'react-router-dom'
import type { Article } from '../types'
import { formatDate } from '../lib/format'
import { onCoverImageError } from '../lib/coverPlaceholder'
import { SaveButton } from './SaveButton'

interface ArticleCardProps {
  article: Article
  variant?: 'default' | 'horizontal' | 'featured' | 'compact' | 'text' | 'standard-wide'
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

  return (
    <article className="article-card" data-variant={variant}>
      {variant === 'featured' || variant === 'standard-wide' ? (
        <>
          <Link
            to={`/article/${article.slug}`}
            className="article-card__media"
            aria-label={titleAlt}
          >
            <img
              src={article.coverImage}
              alt={titleAlt}
              loading="lazy"
              onError={(e) => onCoverImageError(e, article.slug)}
              className="article-card__image"
            />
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
            <img
              src={article.coverImage}
              alt={titleAlt}
              loading="lazy"
              onError={(e) => onCoverImageError(e, article.slug)}
              className="article-card__image"
            />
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
