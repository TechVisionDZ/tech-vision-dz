import type { Article } from '../types'
import { formatDate } from '../lib/format'

interface ArticleViewProps {
  article: Article
}

export function ArticleView({ article }: ArticleViewProps) {
  return (
    <article className="article">
      <header className="article__header">
        <a className="article__category" href={`/category/${article.category.slug}`}>
          {article.category.name}
        </a>
        <h1 className="article__title">{article.title}</h1>
        {article.excerpt && (
          <p className="article__lead">{article.excerpt}</p>
        )}
        <div className="article__byline">
          <a
            className="article__author"
            href={`/author/${article.author.slug}`}
          >
            {article.author.name}
          </a>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt}>
            {formatDate(article.publishedAt)}
          </time>
          <span aria-hidden="true">·</span>
          <span>{article.readingTimeMinutes} دقائق قراءة</span>
        </div>
      </header>

      <img
        className="article__cover"
        src={article.coverImage}
        alt={article.title}
      />

      <div className="article__content">
        {article.content.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      {article.tagLinks && article.tagLinks.length > 0 ? (
        <div className="article__tags">
          {article.tagLinks.map((tag) => (
            <a
              key={tag.slug}
              href={`/tag/${tag.slug}`}
              className="article__tag"
            >
              #{tag.label}
            </a>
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
    </article>
  )
}
