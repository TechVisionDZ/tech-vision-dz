import { Fragment, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { Article } from '../types'
import { useAuth } from '../lib/auth-context'
import { formatDate } from '../lib/format'
import { onCoverImageError } from '../lib/coverPlaceholder'
import { articleUrl } from '../lib/origin'
import { getPublicMediaUrl } from '../lib/supabase/storage'
import { resolveAffiliateLinkById } from '../lib/supabase/queries'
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

// Only render http(s) or same-origin relative targets in <a href>. Blocks
// stored XSS vectors (javascript:/data:) and unknown schemes injected into
// stored fields like articles.download_url.
function isSafeHref(url: string): boolean {
  if (url.startsWith('/')) return true
  try {
    const protocol = new URL(url).protocol
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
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

// Link ids are always full UUIDs coming from the published-article RPC. A
// malformed value cannot resolve through the typed RPC and is treated as
// absent (the CTA simply does not render).
const AFFILIATE_LINK_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function AffiliateCta({
  linkId,
  articleId,
}: {
  linkId: string
  articleId: string
}) {
  const [resolved, setResolved] = useState<{ linkId: string; slug: string } | null>(null)

  useEffect(() => {
    let active = true

    // Only resolve well-formed ids so garbage values never hit the RPC.
    if (!AFFILIATE_LINK_ID_RE.test(linkId)) {
      return () => {
        active = false
      }
    }

    async function resolve() {
      const info = await resolveAffiliateLinkById(linkId)
      if (active && info) {
        setResolved({ linkId: info.linkId, slug: info.slug })
      }
    }

    void resolve()
    return () => {
      active = false
    }
  }, [linkId])

  // While resolving, on resolver failure (missing / paused / archived /
  // errored), or when the resolved link no longer matches the requested id,
  // render no CTA — never a fabricated link.
  if (!resolved || resolved.linkId !== linkId) {
    return null
  }

  return (
    <aside className="article-affiliate-cta" role="note">
      <p className="article-affiliate-cta__text">
        رابط إحالة لهذا المقال — قد نحصل على عمولة دون أي تكلفة إضافية عليك.
      </p>
      <a
        className="article-affiliate-cta__button"
        href={`/go/${encodeURIComponent(resolved.slug)}?article=${encodeURIComponent(articleId)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        زيارة الموقع
      </a>
    </aside>
  )
}

function ArticleDownloadButton({
  downloadLink,
  articleId,
  software,
  articlePath,
}: {
  downloadLink: Article['downloadLink']
  articleId: string
  software?: NonNullable<Article['software']> | null
  articlePath: string
}) {
  const { session } = useAuth()
  const [showAuthNotice, setShowAuthNotice] = useState(false)

  const file = software?.downloadFile
  const fileUrl =
    file?.bucket && file.storagePath
      ? getPublicMediaUrl(file.bucket, file.storagePath)
      : null
  const downloadHref = downloadLink
    ? `/go/d/${downloadLink.slug}?article=${encodeURIComponent(articleId)}`
    : fileUrl ?? software?.downloadUrl ?? null
  const safeHref = downloadHref && isSafeHref(downloadHref) ? downloadHref : null
  if (!safeHref) {
    return null
  }

  // Guests must sign in before downloading. The button never navigates for
  // them; instead it reveals a notice with login/register actions. The real
  // enforcement lives server-side in the /go/d/ redirect entry point.
  if (!session) {
    return (
      <span className="article-software__download-wrap">
        <button
          type="button"
          className="article-software__download"
          aria-expanded={showAuthNotice}
          onClick={() => setShowAuthNotice((visible) => !visible)}
        >
          تحميل
        </button>
        {showAuthNotice && (
          <div className="article-download-auth" role="note">
            <p className="article-download-auth__text">
              لازم تسجل الدخول باش تقدر تحمّل البرامج والتطبيقات.
            </p>
            <div className="article-download-auth__actions">
              <Link
                className="button button--sm"
                to="/auth/login"
                state={{ from: articlePath }}
              >
                تسجيل الدخول
              </Link>
              <Link
                className="button button--sm button--secondary"
                to="/auth/register"
                state={{ from: articlePath }}
              >
                إنشاء حساب
              </Link>
            </div>
          </div>
        )}
      </span>
    )
  }

  const downloadAttrs = downloadLink
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : fileUrl
      ? { download: true }
      : { target: '_blank', rel: 'noopener noreferrer' }
  return (
    <a className="article-software__download" href={safeHref} {...downloadAttrs}>
      تحميل
    </a>
  )
}

function ArticleSoftware({
  software,
  downloadLink,
  articleId,
  articlePath,
}: {
  software: NonNullable<Article['software']>
  downloadLink: Article['downloadLink']
  articleId: string
  articlePath: string
}) {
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
      <ArticleDownloadButton
        downloadLink={downloadLink}
        articleId={articleId}
        software={software}
        articlePath={articlePath}
      />
    </aside>
  )
}

export function ArticleView({ article }: ArticleViewProps) {
  const location = useLocation()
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

      {article.software ? (
        <ArticleSoftware
          software={article.software}
          downloadLink={article.downloadLink}
          articleId={article.id}
          articlePath={location.pathname}
        />
      ) : article.downloadLink ? (
        <div className="article-software">
          <ArticleDownloadButton
            downloadLink={article.downloadLink}
            articleId={article.id}
            articlePath={location.pathname}
          />
        </div>
      ) : null}

      {article.affiliateLinkId && (
        <AffiliateCta linkId={article.affiliateLinkId} articleId={article.id} />
      )}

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