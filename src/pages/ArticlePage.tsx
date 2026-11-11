import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { CommentsSection } from '../components/CommentsSection'
import { Container } from '../components/Container'
import type { Article } from '../types'
import type { PublicArticle } from '../lib/supabase/types'
import {
  getPublishedArticleBySlug,
  getArticleTranslationAlternates,
  type ArticleTranslationAlternate,
} from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { toOriginalObjectUrl } from '../lib/mediaUrl'
import { usePageMeta } from '../lib/usePageMeta'
import { useSite } from '../lib/site'
import { newsArticleSchema, articleBreadcrumb, pickArticleDescription } from '../lib/seo'
import { canonicalUrl, articleLanguageUrl, articleLanguagePath } from '../lib/origin'
import {
  DEFAULT_LANGUAGE,
  isSupportedLanguage,
  type LanguageCode,
} from '../lib/locale'

const MISSING_NOTICE: Record<string, string> = {
  ar: 'لم تتوفّر هذه المقالة بالعربية الفصحى بعد، تعرض النُسخة الأصلية بالدارجة.',
  en: "This article is not available in English yet. Showing the original Algerian Darija version.",
  fr: 'Cet article n’est pas encore disponible en français. Affichage de la version originale en darija.',
  ru: 'Эта статья пока недоступна на русском языке. Показана оригинальная версия на алжирском дарижа.',
}

export function ArticlePage() {
  const { slug, lang } = useParams<{ slug: string; lang?: string }>()
  const { settings } = useSite()
  const [rawArticle, setRawArticle] = useState<PublicArticle | null>(null)
  const [article, setArticle] = useState<Article | null>(null)
  const [alternates, setAlternates] = useState<ArticleTranslationAlternate[]>([])
  const [activeLanguage, setActiveLanguage] = useState<LanguageCode>(
    DEFAULT_LANGUAGE,
  )
  const [missing, setMissing] = useState(false)
  const [ready, setReady] = useState(false)
  const siteName = settings.site_name || 'TECH VISION DZ'

  const requestedLanguage: LanguageCode =
    lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE

  useEffect(() => {
    let active = true
    async function load() {
      try {
        let row = slug
          ? await getPublishedArticleBySlug(slug, requestedLanguage)
          : null
        let languageUsed =
          row?.id != null ? requestedLanguage : DEFAULT_LANGUAGE
        let translationMissing = false

        if (!row && requestedLanguage !== DEFAULT_LANGUAGE) {
          row = slug
            ? await getPublishedArticleBySlug(slug, DEFAULT_LANGUAGE)
            : null
          if (row?.id) {
            languageUsed = DEFAULT_LANGUAGE
            translationMissing = true
          }
        }

        if (!active) return
        setRawArticle(row)
        setArticle(row ? mapPublicArticle(row) : null)
        setMissing(translationMissing)
        setActiveLanguage(languageUsed)

        if (row?.id) {
          getArticleTranslationAlternates(row.id)
            .then((available) => {
              if (active) setAlternates(available)
            })
            .catch(() => {
              if (active) setAlternates([])
            })
        } else {
          setAlternates([])
        }
      } catch {
        if (active) {
          setRawArticle(null)
          setArticle(null)
          setAlternates([])
        }
      } finally {
        if (active) setReady(true)
      }
    }
    load()

    return () => {
      active = false
    }
  }, [slug, requestedLanguage])

  const sourceSlug =
    alternates.find((a) => a.languageCode === DEFAULT_LANGUAGE)?.slug ??
    article?.slug

  // Social crawlers and the build-time OG prerenderer must always receive the
  // original, untransformed object URL. `coverImage` is a display derivative for
  // the page itself, so it is unwrapped back to the source object here; this is
  // a no-op for external and placeholder URLs.
  const ogImage =
    article && /^https?:\/\//i.test(article.coverImage)
      ? toOriginalObjectUrl(article.coverImage)
      : undefined

  // Resolved with the same chain the build-time prerenderer uses
  // (scripts/generate-og.mjs pickDescription): meta_description -> excerpt ->
  // first meaningful body text. When nothing yields text this is null and
  // usePageMeta falls back to the site-wide description, exactly as the
  // prerenderer falls back to SITE_DESCRIPTION.
  const resolvedDescription =
    article && rawArticle
      ? pickArticleDescription({
          metaDescription: rawArticle.metaDescription,
          excerpt: rawArticle.excerpt,
          body: rawArticle.body,
        })
      : null

  usePageMeta(
    article && rawArticle
      ? {
          // seo_title is a <title>/og:title override only; the visible <h1>
          // still renders article.title (mirrors the prerenderer).
          title: rawArticle.seoTitle || article.title,
          description: resolvedDescription ?? undefined,
          // Self-referencing canonical for the language actually rendered.
          // Every translation used to canonicalise to the Darija source while
          // also declaring itself as an hreflang alternate, so search engines
          // collapsed all languages into one page. When a requested translation
          // is missing, `activeLanguage` is the source language and
          // `article.slug` is the source slug, so this still resolves to the
          // page whose content is on screen (that case is noindex,follow).
          canonicalPath: articleLanguagePath(activeLanguage, article.slug),
          ogType: 'article',
          twitterCard: 'summary_large_image',
          ogImage,
          languageCode: activeLanguage,
          alternates: alternates.map((a) => ({
            languageCode: a.languageCode,
            href: articleLanguageUrl(a.languageCode, a.slug),
          })),
          ...(missing && requestedLanguage !== DEFAULT_LANGUAGE
            ? { robots: 'noindex,follow' }
            : {}),
          jsonLd: [
            newsArticleSchema({
              title: article.title,
              description: resolvedDescription ?? undefined,
              image: ogImage,
              datePublished: article.publishedAt || undefined,
              authorName: article.author.name || undefined,
              authorUrl: article.author.slug
                ? canonicalUrl(`/author/${article.author.slug}`)
                : undefined,
              publisherName: siteName,
              publisherUrl: canonicalUrl('/'),
              // The page itself is the entity, in the language it rendered.
              // Pointing this at the Darija source described a different URL
              // than the one the document canonicalises to.
              mainEntityOfPage: canonicalUrl(
                articleLanguagePath(activeLanguage, article.slug),
              ),
            }),
            articleBreadcrumb(article, article.category, activeLanguage),
          ],
        }
      : {},
  )

  if (!ready) {
    return (
      <div className="page-section">
        <Container>
          <p className="empty-state">جاري التحميل...</p>
        </Container>
      </div>
    )
  }

  if (!article || !rawArticle || !sourceSlug) {
    return <Navigate to="/404" replace />
  }

  const notice = missing ? MISSING_NOTICE[requestedLanguage] ?? undefined : undefined

  return (
    <div className="page-section">
      <Container>
        {notice && (
          <div className="article-missing-notice" role="note">
            {notice}
          </div>
        )}
        <div className="article-layout">
          <LanguageSwitcher
            currentLanguage={activeLanguage}
            alternates={alternates.map((a) => ({
              languageCode: a.languageCode,
              slug: a.slug,
            }))}
          />
          <ArticleView article={article} language={activeLanguage} />
        </div>
        <CommentsSection articleId={rawArticle.id} />
      </Container>
    </div>
  )
}