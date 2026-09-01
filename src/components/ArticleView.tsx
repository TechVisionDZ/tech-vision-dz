import { Link } from 'react-router-dom'
import type { Article } from '../types'
import { formatDate } from '../lib/format'
import { onCoverImageError } from '../lib/coverPlaceholder'
import { articleUrl } from '../lib/origin'
import { ShareButtons } from './ShareButtons'

interface ArticleViewProps {
  article: Article
}

export function ArticleView({ article }: ArticleViewProps) {
  const url = articleUrl(article.slug)

  return (
    <article className="article">
      <header className="article__header">
        <Link className="article__category" to={`/category/${article.category.slug}`}>
          {article.category.name}
        </Link>
        <h1 className="article__title">{article.title}</h1>
        {article.excerpt && (
          <p className="article__lead">{article.excerpt}</p>
        )}
        <div className="article__byline">
          <Link
            className="article__author"
            to={`/author/${article.author.slug}`}
          >
            {article.author.name}
          </Link>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt}>
            {formatDate(article.publishedAt)}
          </time>
          <span aria-hidden="true">·</span>
          <span>{article.readingTimeMinutes} دقائق قراءة</span>
          {article.viewsCount != null && article.viewsCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{article.viewsCount} مشاهدة</span>
            </>
          )}
        </div>
      </header>

      <img
        className="article__cover"
        src={article.coverImage}
        alt={article.title}
        onError={(e) => onCoverImageError(e, article.slug)}
      />

      <div className="article__content">
        {article.content.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      {article.tagLinks && article.tagLinks.length > 0 ? (
        <div className="article__tags">
          {article.tagLinks.map((tag) => (
            <Link
              key={tag.slug}
              to={`/tag/${tag.slug}`}
              className="article__tag"
            >
              #{tag.label}
            </Link>
          ))}
        </div>
      ) : (
        article.tags.length > 0 && (
          <div className="article__tags">
            {article.tags.map((tag) => (
              <span key={tag} className="article__tag">
                #{tag}
              </span>
            ))}
          </div>
        )
      )}

      <ShareButtons url={url} title={article.title} />
    </article>
  )
}
