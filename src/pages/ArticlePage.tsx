import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { Container } from '../components/Container'
import type { Article } from '../types'
import { getPublishedArticleBySlug } from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>()
  const [article, setArticle] = useState<Article | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const row = slug
          ? await getPublishedArticleBySlug(slug, 'ar')
          : null
        if (active) setArticle(row ? mapPublicArticle(row) : null)
      } catch {
        if (active) setArticle(null)
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug])

  if (!ready) {
    return (
      <div className="page-section">
        <Container>
          <p className="empty-state">جاري التحميل...</p>
        </Container>
      </div>
    )
  }

  if (!article) {
    return <Navigate to="/404" replace />
  }

  return (
    <div className="page-section">
      <Container>
        <div className="article-layout">
          <ArticleView article={article} />
        </div>
      </Container>
    </div>
  )
}
