import { useEffect, useState } from 'react'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import type { Article } from '../types'
import { getPublishedArticles } from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { DEFAULT_LANGUAGE } from '../lib/locale'

export function NewsPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const rows = await getPublishedArticles(DEFAULT_LANGUAGE)
        if (active) setArticles(rows.map(mapPublicArticle))
      } catch {
        if (active) setArticles([])
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  usePageMeta({
    title: 'جميع الأخبار',
    description: 'آخر المستجدات التقنية في الجزائر والعالم',
    canonicalPath: '/news',
  })

  return (
    <div className="page-section">
      <Container>
        <SectionHeading
          title="جميع الأخبار"
          description="آخر المستجدات التقنية في الجزائر والعالم"
        />
        {!ready ? (
          <p className="empty-state">جاري التحميل...</p>
        ) : articles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات منشورة بعد.</p>
        ) : (
          <div className="listing">
            <ArticleCard article={articles[0]} variant="standard-wide" />
            {articles.length > 1 && (
              <div className="grid grid--3 listing__rest">
                {articles.slice(1).map((article) => (
                  <ArticleCard key={article.slug} article={article} />
                ))}
              </div>
            )}
          </div>
        )}
      </Container>
    </div>
  )
}
