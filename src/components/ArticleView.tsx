import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import type { Article } from '../types'
import { formatDate } from '../lib/format'
import { onCoverImageError } from '../lib/coverPlaceholder'
import { articleUrl } from '../lib/origin'
import { getPublicMediaUrl } from '../lib/supabase/storage'
import { ShareButtons } from './ShareButtons'
import { SaveButton } from './SaveButton'
import { AdSlot } from './AdSlot'
import { AffiliateDisclosure } from './AffiliateDisclosure'
import { EmbedBlock } from './EmbedBlock'
import { parseArticleLines, youtubeVideoId } from '../lib/embeds/parse'

interface ArticleViewProps {
  article: Article
}

function youtubeEmbedUrl(url: string): string | null {
  try {
    const id = youtubeVideoId(new URL(url))
    return id ? `https://www.youtube.com/embed/${id}` : null
  } catch {
    return null
  }
}

function ArticleVideo({ video }: { video: NonNullable<Article['video']> }) {
  if (video.kind === 'upload') {
    const src = getPublicMediaUrl(video.bucket, video.storagePath)
    if (!src) {
      return null
    }
    return (
      <div className="article__video">
        <video controls preload="metadata" src={src}>
          <p>متصفحك لا يدعم تشغيل الفيديو.</p>
        </video>
      </div>
    )
  }
  const embed = youtubeEmbedUrl(video.url)
  if (embed) {
    return (
      <div className="article__video">
        <iframe
          src={embed}
          title="فيديو المقال"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    )
  }
  return (
    <div className="article__video">
      <video controls preload="metadata" src={video.url}>
        <p>متصفحك لا يدعم تشغيل الفيديو.</p>
      </video>
    </div>
  )
}

function ArticleGallery({ images, title }: { images: string[]; title: string }) {
  if (images.length === 0) {
    return null
  }
  return (
    <div className="article__gallery" role="group" aria-label={`معرض صور: ${title}`}>
      {images.map((src, index) => (
        <img
          key={src}
          className="article__gallery-img"
          src={src}
          alt={`${title} — صورة ${index + 1}`}
          loading="lazy"
        />
      ))}
    </div>
  )
}

function ArticleSoftware({
  software,
  downloadLink,
  articleId,
}: {
  software: NonNullable<Article['software']>
  downloadLink: Article['downloadLink']
  articleId: string
}) {
  const file = software.downloadFile
  const fileUrl =
    file?.bucket && file.storagePath
      ? getPublicMediaUrl(file.bucket, file.storagePath)
      : null
  // A download redirect link takes priority and hides the real destination
  // from the article HTML entirely (the editor enforces exclusivity). The
  // article id rides along as a query param so click recording can attribute
  // the click to the article that generated it.
  const downloadHref = downloadLink
    ? `/go/d/${downloadLink.slug}?article=${encodeURIComponent(articleId)}`
    : fileUrl ?? software.downloadUrl
  const downloadAttrs = downloadLink
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : fileUrl
      ? { download: true }
      : { target: '_blank', rel: 'noopener noreferrer' }
  return (
    <aside className="article-software">
      <div className="article-software__info">
        <h3 className="article-software__name" dir="ltr">
          {software.name}
        </h3>
        {software.version && (
          <p className="article-software__version" dir="ltr">
            الإصدار: <span>{software.version}</span>
          </p>
        )}
      </div>
      {downloadHref && (
        <a className="article-software__download" href={downloadHref} {...downloadAttrs}>
          تحميل
        </a>
      )}
    </aside>
  )
}

export function ArticleView({ article }: ArticleViewProps) {
  const url = articleUrl(article.slug)
  const blocks = parseArticleLines(article.content)
  const paragraphBlockIndexes: number[] = []
  blocks.forEach((block, index) => {
    if (block.type === 'paragraph') {
      paragraphBlockIndexes.push(index)
    }
  })
  const midAdIndex =
    paragraphBlockIndexes.length >= 4
      ? paragraphBlockIndexes[Math.floor(paragraphBlockIndexes.length / 2)]
      : -1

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

      {article.gallery && article.gallery.length > 0 && (
        <ArticleGallery images={article.gallery} title={article.title} />
      )}

      {article.video && <ArticleVideo video={article.video} />}

      {article.affiliateLinkId && <AffiliateDisclosure />}

      <div className="article__content">
        {blocks.map((block, index) => {
          if (block.type === 'embed') {
            return <EmbedBlock key={index} embed={block.embed} />
          }
          return (
            <Fragment key={index}>
              <p>{block.text}</p>
              {index === midAdIndex && <AdSlot placement="article" />}
            </Fragment>
          )
        })}
      </div>

      {article.software && <ArticleSoftware software={article.software} downloadLink={article.downloadLink} articleId={article.id} />}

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

      <div className="article__actions">
        <SaveButton articleId={article.id} />
      </div>

      <ShareButtons url={url} title={article.title} />
    </article>
  )
}