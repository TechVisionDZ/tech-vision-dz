import { Fragment, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Article } from '../types'
import { onCoverImageError } from '../lib/coverPlaceholder'
import { COVER_IMAGE_WIDTH, resizeTransformedImageUrl } from '../lib/mediaUrl'
import { DEFAULT_LANGUAGE, htmlDir, htmlLang, type LanguageCode } from '../lib/locale'
import {
  CARD_IMAGE_SRCSET_WIDTHS,
  COVER_IMAGE_SRCSET_WIDTHS,
  buildImageSrcSet,
} from '../lib/responsiveImage'
import { getPublicMediaUrl } from '../lib/supabase/storage'
import { resolveAffiliateLinkById } from '../lib/supabase/queries'
import { SaveButton } from './SaveButton'
import { AffiliateDisclosure } from './AffiliateDisclosure'
import { EmbedBlock } from './EmbedBlock'
import { ArticleShare } from './ArticleShare'
import { SocialFollow } from './SocialFollow'
import { ImageLightbox } from './ImageLightbox'
import { ArticleComments } from './ArticleComments'
import { getUiStrings } from '../lib/uiStrings'
import { useSite } from '../lib/site'
import { parseArticleLines, youtubeVideoId } from '../lib/embeds/parse'
import { splitTextLinks } from '../lib/articleText'

interface ArticleViewProps {
  article: Article
  /** Language of the article content itself; the site chrome stays RTL. */
  language?: LanguageCode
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
  const [activated, setActivated] = useState(false)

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
    // Same rule as the in-body embeds: the YouTube frame is the request that
    // hands the visitor's IP and referrer to Google, so it only mounts after an
    // explicit click. The block is visible either way, so the article layout
    // does not shift once the frame replaces the placeholder.
    if (!activated) {
      return (
        <div className="article__video">
          <div className="embed-block_placeholder">
            <p className="embed-block_placeholder__label">فيديو من يوتيوب</p>
            <p className="embed-block_placeholder__note">
              لا يتصل هذا القسم بيوتيوب إلا بعد ضغطك على الزر أدناه. عند
              التشغيل يتصل متصفحك بخوادم يوتيوب وقد يطّلع مزودها على عنوان IP
              الخاص بك.
            </p>
            <button
              type="button"
              className="embed-block_placeholder__button"
              onClick={() => setActivated(true)}
            >
              تشغيل الفيديو
            </button>
            <a
              className="embed-block_placeholder__link"
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
            >
              مشاهدة على يوتيوب
            </a>
          </div>
        </div>
      )
    }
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

// The single main cover is the article page's LCP image: it is served eagerly
// at high priority with a width ladder, and it carries its intrinsic ratio so
// the box is reserved before the bytes arrive.
function ArticleCover({
  article,
  onOpen,
  viewLabel,
}: {
  article: Article
  onOpen: () => void
  viewLabel: string
}) {
  const coverSrc = resizeTransformedImageUrl(article.coverImage, COVER_IMAGE_WIDTH)
  const coverSrcSet = buildImageSrcSet(coverSrc, COVER_IMAGE_SRCSET_WIDTHS)
  return (
    <div className="article__cover-frame">
      <img
        className="article__cover"
        src={coverSrc}
        srcSet={coverSrcSet}
        sizes={coverSrcSet ? '(min-width: 60rem) 820px, 100vw' : undefined}
        alt={article.title}
        width={COVER_IMAGE_WIDTH}
        height={675}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        onError={(e) => onCoverImageError(e, article.slug)}
      />
      <button
        type="button"
        className="article__media-zoom"
        onClick={onOpen}
        aria-label={viewLabel}
        title={viewLabel}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M16 16l4.5 4.5M11 8v6M8 11h6" />
        </svg>
      </button>
    </div>
  )
}

function ArticleGallery({
  images,
  title,
  onOpen,
  viewLabel,
}: {
  images: string[]
  title: string
  onOpen: (src: string, alt: string) => void
  viewLabel: string
}) {
  if (images.length === 0) {
    return null
  }
  return (
    <div className="article__gallery" role="group" aria-label={`معرض صور: ${title}`}>
      {images.map((src, index) => {
        const srcSet = buildImageSrcSet(src, CARD_IMAGE_SRCSET_WIDTHS)
        const alt = `${title} — صورة ${index + 1}`
        return (
          <button
            key={src}
            type="button"
            className="article__gallery-item"
            onClick={() => onOpen(src, alt)}
            aria-label={`${viewLabel}: ${alt}`}
          >
            <img
              className="article__gallery-img"
              src={src}
              srcSet={srcSet}
              sizes={srcSet ? '(min-width: 48rem) 33vw, 50vw' : undefined}
              alt={alt}
              width={640}
              height={400}
              loading="lazy"
              decoding="async"
              onError={(e) => onCoverImageError(e, title)}
            />
          </button>
        )
      })}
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
}: {
  downloadLink: Article['downloadLink']
  articleId: string
  software?: NonNullable<Article['software']> | null
}) {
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

  // Public download: every visitor gets a real, navigable link. Authenticated
  // visitors resolve it exactly the same way, through /go/d/{slug}.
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
}: {
  software: NonNullable<Article['software']>
  downloadLink: Article['downloadLink']
  articleId: string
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
      />
    </aside>
  )
}

export function ArticleView({
  article,
  language = DEFAULT_LANGUAGE,
}: ArticleViewProps) {
  const blocks = parseArticleLines(article.content)
  const strings = getUiStrings(language)
  const { socialLinks } = useSite()
  const [viewer, setViewer] = useState<{ src: string; alt: string } | null>(null)
  const closeViewer = useCallback(() => setViewer(null), [])
  // The document stays `dir="rtl"` (Arabic chrome); only the article-language
  // text opts into its own writing direction and language, so a French or
  // English article reads LTR while the navigation keeps its RTL layout and
  // screen readers pronounce each region with the right rules.
  const contentLang = htmlLang(language)
  const contentDir = htmlDir(language)

  return (
    <article className="article">
      <header className="article__header">
        <Link className="article__category" to={`/category/${article.category.slug}`}>
          {article.category.name}
        </Link>
        <h1 className="article__title" lang={contentLang} dir={contentDir}>
          {article.title}
        </h1>
        {article.excerpt && (
          <p className="article__lead" lang={contentLang} dir={contentDir}>
            {article.excerpt}
          </p>
        )}
        {/* Publication date and view count are admin-only by design and are
            never rendered to visitors. `publishedAt` still exists on the
            public payload because it feeds SEO (datePublished / sitemap / OG);
            `viewsCount` is not part of it at all (see migration 0068). */}
        <div className="article__byline">
          <Link
            className="article__author"
            to={`/author/${article.author.slug}`}
          >
            {article.author.name}
          </Link>
          <span aria-hidden="true">·</span>
          <span>{article.readingTimeMinutes} دقائق قراءة</span>
        </div>
      </header>

      <ArticleCover
        article={article}
        onOpen={() => setViewer({ src: article.coverImage, alt: article.title })}
        viewLabel={strings.viewImage}
      />

      {article.gallery && article.gallery.length > 0 && (
        <ArticleGallery
          images={article.gallery}
          title={article.title}
          onOpen={(src, alt) => setViewer({ src, alt })}
          viewLabel={strings.viewImage}
        />
      )}

      {article.video && <ArticleVideo video={article.video} />}

      {article.affiliateLinkId && <AffiliateDisclosure />}

      <div className="article__content" lang={contentLang} dir={contentDir}>
        {blocks.map((block, index) => {
          if (block.type === 'embed') {
            return <EmbedBlock key={index} embed={block.embed} />
          }
          if (block.type === 'heading') {
            return block.level === 2 ? (
              <h2 key={index}>{block.text}</h2>
            ) : (
              <h3 key={index}>{block.text}</h3>
            )
          }
          if (block.type === 'list') {
            const items = block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{renderText(item)}</li>
            ))
            return block.ordered ? (
              <ol key={index}>{items}</ol>
            ) : (
              <ul key={index}>{items}</ul>
            )
          }
          if (block.type === 'quote') {
            return (
              <blockquote key={index}>
                <p>{renderText(block.text)}</p>
              </blockquote>
            )
          }
          return <p key={index}>{renderText(block.text)}</p>
        })}
      </div>

      {article.software ? (
        <ArticleSoftware
          software={article.software}
          downloadLink={article.downloadLink}
          articleId={article.id}
        />
      ) : article.downloadLink ? (
        <div className="article-software">
          <ArticleDownloadButton
            downloadLink={article.downloadLink}
            articleId={article.id}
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

      <ArticleShare
        title={article.title}
        slug={article.slug}
        language={language}
      />

      <div className="article__actions">
        <SaveButton articleId={article.id} />
      </div>

      <ArticleComments articleId={article.id} language={language} />

      {/* The article's own follow call-to-action. The footer only keeps the
          social icons; this dedicated section is the one follow entry point
          for the CMS `social_links` accounts, and it sits at the end of the
          article, before the related-content block the page adds below. */}
      {socialLinks.length > 0 && (
        <section
          className="article-follow"
          aria-label={strings.followTitle}
          lang={contentLang}
          dir={contentDir}
        >
          <p className="article-follow__intro">{strings.followIntro}</p>
          <SocialFollow language={language} />
        </section>
      )}

      {viewer && (
        <ImageLightbox
          src={viewer.src}
          alt={viewer.alt}
          dialogLabel={strings.imageViewerLabel}
          closeLabel={strings.closeImage}
          onClose={closeViewer}
        />
      )}
    </article>
  )
}
// Bare URLs written in the body become links; everything else stays text.
function renderText(text: string) {
  const segments = splitTextLinks(text)
  if (segments.every((segment) => segment.type === 'text')) {
    return text
  }
  return segments.map((segment, index) =>
    segment.type === 'link' ? (
      <a
        key={index}
        href={segment.value}
        target="_blank"
        rel="noopener noreferrer nofollow"
      >
        {segment.value}
      </a>
    ) : (
      <Fragment key={index}>{segment.value}</Fragment>
    ),
  )
}
