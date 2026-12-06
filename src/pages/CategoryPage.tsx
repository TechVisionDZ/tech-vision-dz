import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { CategoryNav } from '../components/CategoryNav'
import { PageTitle } from '../components/PageTitle'
import { Container } from '../components/Container'
import { Pagination } from '../components/Pagination'
import { usePagedList } from '../hooks/usePagedList'
import { PAGE_SIZE } from '../lib/pagination'
import type { Article, Category } from '../types'
import { getPublishedArticlesByCategoryPage, getPublishedCategoryBySlug } from '../lib/supabase/queries'
import { mapPublicArticle, mapPublicCategory } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { categoryBreadcrumb } from '../lib/seo'
import { DEFAULT_LANGUAGE } from '../lib/locale'

interface CategoryHeader { key: string; value: Category | null }
interface CategoryList { key: string; page: number; items: Article[]; total: number }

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

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const [header, setHeader] = useState<CategoryHeader | null>(null)
  const [list, setList] = useState<CategoryList | null>(null)
  const { page, setPage } = usePagedList({ resetOn: [slug] })
  const key = slug ?? ''
  const headerReady = key === '' || header?.key === key
  const listReady = key === '' || (list?.key === key && list.page === page)
  const ready = headerReady && listReady
  const category = header?.key === key ? header.value : null
  const listMatches = list?.key === key && list.page === page
  const visibleArticles = listMatches ? list.items : []
  const total = listMatches ? list.total : 0

  useEffect(() => {
    if (!slug) return
    let active = true
    const requestKey = slug
    async function load() {
      try {
        const categoryRow = await getPublishedCategoryBySlug(requestKey, DEFAULT_LANGUAGE)
        if (!active) return
        setHeader({ key: requestKey, value: categoryRow ? mapPublicCategory(categoryRow) : null })
      } catch {
        if (!active) return
        setHeader({ key: requestKey, value: null })
      }
    }
    load()
    return () => { active = false }
  }, [slug])

  useEffect(() => {
    if (!slug) return
    let active = true
    const requestKey = slug
    async function load() {
      try {
        const result = await getPublishedArticlesByCategoryPage(requestKey, DEFAULT_LANGUAGE, page, PAGE_SIZE)
        if (!active) return
        setList({ key: requestKey, page, items: result.items.map(mapPublicArticle), total: result.total })
      } catch {
        if (!active) return
        setList({ key: requestKey, page, items: [], total: 0 })
      }
    }
    load()
    return () => { active = false }
  }, [slug, page])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  useEffect(() => {
    if (ready && page > totalPages) setPage(totalPages)
  }, [ready, page, totalPages, setPage])

  usePageMeta({
    title: category?.name ?? 'التصنيف',
    description: category?.description ?? 'مقالات حسب التصنيف.',
    canonicalPath: slug ? `/category/${slug}` : '/news',
    jsonLd: category ? [categoryBreadcrumb(category)] : [],
    prevPath: page > 1 ? (page === 2 ? `/category/${slug}` : `/category/${slug}?page=${page - 1}`) : undefined,
    nextPath: page < totalPages ? `/category/${slug}?page=${page + 1}` : undefined,
  })

  if (!slug) return <Navigate to="/news" replace />
  if (!ready) {
    return (
      <div className="page-section">
        <Container>
          <p className="empty-state">جارٍ تحميل المقالات...</p>
        </Container>
      </div>
    )
  }
  if (!category) return <Navigate to="/404" replace />

  const mixed = mixEditorial(visibleArticles)

  return (
    <div className="page-section">
      <Container>
        <PageTitle title={category.name} description={category.description} />
        <CategoryNav activeSlug={category.slug} />
        {visibleArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات في هذا التصنيف حالياً.</p>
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
