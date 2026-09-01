import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { CommentsSection } from '../components/CommentsSection'
import { Container } from '../components/Container'
import type { Article } from '../types'
import type { PublicArticle } from '../lib/supabase/types'
import { getPublishedArticleBySlug } from '../lib/supabase/queries'
import { trackArticleView } from '../lib/viewTracker'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { DEFAULT_LANGUAGE } from '../lib/locale'

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>()
  const [rawArticle, setRawArticle] = useState<PublicArticle | null>(null)
  const [article, setArticle] = useState<Article | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const row = slug
          ? await getPublishedArticleBySlug(slug, DEFAULT_LANGUAGE)
          : null
        if (!active) return
        setRawArticle(row)
        setArticle(row ? mapPublicArticle(row) : null)
        if (row?.id) {
          trackArticleView(row.id, row.slug)
        }
      } catch {
        if (active) {
          setRawArticle(null)
          setArticle(null)
        }
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug])

  usePageMeta(
    article
      ? {
          title: article.title,
          description: article.excerpt || undefined,
          canonicalPath: `/article/${article.slug}`,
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

  if (!article || !rawArticle) {
    return <Navigate to="/404" replace />
  }

  return (
    <div className="page-section">
      <Container>
        <div className="article-layout">
          <ArticleView article={article} />
        </div>
        <CommentsSection articleId={rawArticle.id} />
      </Container>
    </div>
  )
}
