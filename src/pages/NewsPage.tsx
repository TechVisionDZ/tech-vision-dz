import { useEffect, useState } from 'react'
import { ArticleCard } from '../components/ArticleCard'
import { CategoryNav } from '../components/CategoryNav'
import { Container } from '../components/Container'
import { PageTitle } from '../components/PageTitle'
import { Pagination } from '../components/Pagination'
import { usePagedList } from '../hooks/usePagedList'
import { PAGE_SIZE } from '../lib/pagination'
import type { Article } from '../types'
import { getPublishedArticlesPage } from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { DEFAULT_LANGUAGE } from '../lib/locale'

export function NewsPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [ready, setReady] = useState(false)
  const { page, setPage } = usePagedList()

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const { items, total } = await getPublishedArticlesPage(
          DEFAULT_LANGUAGE,
          page,
          PAGE_SIZE,
        )
        if (!active) return
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
        if (page > pages) {
          setPage(pages)
          return
        }
        setArticles(items.map(mapPublicArticle))
        setTotalPages(pages)
        if (active) setReady(true)
      } catch {
        if (active) {
          setArticles([])
          setReady(true)
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [page, setPage])

  usePageMeta({
    title: 'جميع الأخبار',
    description: 'آخر المستجدات التقنية في الجزائر والعالم',
    canonicalPath: '/news',
    prevPath: page > 1 ? (page === 2 ? '/news' : `/news?page=${page - 1}`) : undefined,
    nextPath: page < totalPages ? `/news?page=${page + 1}` : undefined,
  })

  return (
    <div className="page-section">
      <Container>
        <PageTitle
          title="جميع الأخبار"
          description="آخر المستجدات التقنية في الجزائر والعالم"
        />
        <CategoryNav activeSlug={null} />
        {!ready ? (
          <p className="empty-state">جاري التحميل...</p>
        ) : articles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات منشورة بعد.</p>
        ) : (
          <>
            <div className="listing">
              <ArticleCard article={articles[0]} variant="standard-wide" priority />
              {articles.length > 1 && (
                <div className="grid grid--3 listing__rest">
                  {articles.slice(1).map((article) => (
                    <ArticleCard key={article.slug} article={article} />
                  ))}
                </div>
              )}
            </div>
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </Container>
    </div>
  )
}