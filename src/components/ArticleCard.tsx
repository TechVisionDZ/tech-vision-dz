import type { Article } from '../types'
import { formatDate } from '../lib/format'
import { onCoverImageError } from '../lib/coverPlaceholder'

interface ArticleCardProps {
  article: Article
  variant?: 'default' | 'horizontal' | 'featured' | 'compact'
}

export function ArticleCard({
  article,
  variant = 'default',
}: ArticleCardProps) {
  return (
    <article className="article-card" data-variant={variant}>
      {variant === 'featured' ? (
        <>
          <a href={`/article/${article.slug}`} className="article-card__media">
            <img
              src={article.coverImage}
              alt={article.title}
              loading="lazy"
              onError={(e) => onCoverImageError(e, article.slug)}
              className="article-card__image"
            />
          </a>
          <div className="article-card__body">
            <span className="article-card__category">
              {article.category.name}
            </span>
            <h3 className="article-card__title">
              <a href={`/article/${article.slug}`}>{article.title}</a>
            </h3>
            <p className="article-card__excerpt">{article.excerpt}</p>
            <ArticleMeta article={article} />
          </div>
        </>
      ) : (
        <>
          <a href={`/article/${article.slug}`} className="article-card__media">
            <img
              src={article.coverImage}
              alt={article.title}
              loading="lazy"
              onError={(e) => onCoverImageError(e, article.slug)}
              className="article-card__image"
            />
          </a>
          <div className="article-card__body">
            <span className="article-card__category">
              {article.category.name}
            </span>
            <h3 className="article-card__title">
              <a href={`/article/${article.slug}`}>{article.title}</a>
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
      <a
        className="article-card__author"
        href={`/author/${article.author.slug}`}
      >
        {article.author.name}
      </a>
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
    </div>
  )
}
