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

function mixEditorial<T>(items: T[]): T[] {
  if (items.length < 5) return items
  const result: T[] = []
  let left = 0
  let right = items.length - 1
  let takeLeft = 2
  let takeRight = 1
  while (left <= right) {
    for (let i = 0; i < takeLeft && left <= right; i += 1) result.push(items[left++])
    for (let i = 0; i < takeRight && left <= right; i += 1) result.push(items[right--])
    takeLeft = takeLeft === 2 ? 1 : 2
    takeRight = takeRight === 1 ? 2 : 1
  }
  return result
}

export function NewsPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [ready, setReady] = useState(false)
  const { page, setPage } = usePagedList()

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const { items, total } = await getPublishedArticlesPage(DEFAULT_LANGUAGE, page, PAGE_SIZE)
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
    return () => { active = false }
  }, [page, setPage])

  usePageMeta({
    title: 'جميع المقالات',
    description: 'آخر المستجدات التقنية في التكنولوجيا والعالم.',
    canonicalPath: '/news',
    prevPath: page > 1 ? (page === 2 ? '/news' : `/news?page=${page - 1}`) : undefined,
    nextPath: page < totalPages ? `/news?page=${page + 1}` : undefined,
  })

  const mixed = mixEditorial(articles)

  return (
    <div className="page-section">
      <Container>
        <PageTitle title="جميع المقالات" description="آخر المستجدات التقنية في التكنولوجيا والعالم." />
        <CategoryNav activeSlug={null} />
        {!ready ? (
          <p className="empty-state">جارٍ تحميل المقالات...</p>
        ) : articles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات منشورة بعد.</p>
        ) : (
          <>
            <div className="editorial-mix">
              {mixed.map((article, index) => {
                const variant = index === 0 ? 'standard-wide' : index % 5 === 4 ? 'horizontal' : 'default'
                const spanClass = index === 0 ? 'editorial-mix__item editorial-mix__item--lead' : index % 5 === 4 ? 'editorial-mix__item editorial-mix__item--wide' : 'editorial-mix__item'
                return (
                  <div key={article.slug} className={spanClass}>
                    <ArticleCard article={article} variant={variant} priority={index === 0} />
                  </div>
                )
              })}
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Container>
    </div>
  )
}
