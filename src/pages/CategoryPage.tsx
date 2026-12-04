import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { CategoryNav } from '../components/CategoryNav'
import { PageTitle } from '../components/PageTitle'
import { Container } from '../components/Container'
import { Pagination } from '../components/Pagination'
import { usePagedList } from '../hooks/usePagedList'
import { PAGE_SIZE } from '../lib/pagination'
import type { Article, Category } from '../types'
import {
  getPublishedArticlesByCategoryPage,
  getPublishedCategoryBySlug,
} from '../lib/supabase/queries'
import { mapPublicArticle, mapPublicCategory } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { categoryBreadcrumb } from '../lib/seo'
import { DEFAULT_LANGUAGE } from '../lib/locale'

// The header and the article list are keyed by the request that produced them, so
// readiness is derived rather than assigned. That keeps the "loading" state from
// being a reset-and-set pair (which would cascade a render on every page change)
// and makes stale data impossible to show: a response only counts once it matches
// the slug/page currently on screen.
interface CategoryHeader {
  key: string
  value: Category | null
}

interface CategoryList {
  key: string
  page: number
  items: Article[]
  total: number
}

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const [header, setHeader] = useState<CategoryHeader | null>(null)
  const [list, setList] = useState<CategoryList | null>(null)
  const { page, setPage } = usePagedList({ resetOn: [slug] })
  // An empty key means the route supplied no slug, which is a 404 rather than a
  // load, so both requests are considered settled.
  const key = slug ?? ''
  const headerReady = key === '' || header?.key === key
  const listReady = key === '' || (list?.key === key && list.page === page)
  // The placeholder stays up until both requests settle, matching the previous
  // single-Promise.all behavior.
  const ready = headerReady && listReady
  const category = header?.key === key ? header.value : null
  const listMatches = list?.key === key && list.page === page
  const visibleArticles = listMatches ? list.items : []
  const total = listMatches ? list.total : 0

  // The category header (name, description, SEO) depends on the slug only, so
  // paging through articles does not refetch it.
  useEffect(() => {
    if (!slug) return
    let active = true
    const requestKey = slug
    async function load() {
      try {
        const categoryRow = await getPublishedCategoryBySlug(
          requestKey,
          DEFAULT_LANGUAGE,
        )
        if (!active) return
        setHeader({
          key: requestKey,
          value: categoryRow ? mapPublicCategory(categoryRow) : null,
        })
      } catch {
        if (!active) return
        setHeader({ key: requestKey, value: null })
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug])

  // Filtering, counting and the 12-row window all happen in Postgres, so the
  // browser renders exactly what it receives instead of slicing a full listing.
  useEffect(() => {
    if (!slug) return
    let active = true
    const requestKey = slug
    async function load() {
      try {
        const result = await getPublishedArticlesByCategoryPage(
          requestKey,
          DEFAULT_LANGUAGE,
          page,
          PAGE_SIZE,
        )
        if (!active) return
        setList({
          key: requestKey,
          page,
          items: result.items.map(mapPublicArticle),
          total: result.total,
        })
      } catch {
        if (!active) return
        setList({ key: requestKey, page, items: [], total: 0 })
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug, page])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  useEffect(() => {
    if (ready && page > totalPages) setPage(totalPages)
  }, [ready, page, totalPages, setPage])

  usePageMeta(
    category
      ? {
          title: category.name,
          description: category.description || undefined,
          canonicalPath: `/category/${category.slug}`,
          prevPath:
            safePage > 1
              ? safePage === 2
                ? `/category/${category.slug}`
                : `/category/${category.slug}?page=${safePage - 1}`
              : undefined,
          nextPath:
            safePage < totalPages
              ? `/category/${category.slug}?page=${safePage + 1}`
              : undefined,
          jsonLd: categoryBreadcrumb(category),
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

  if (!category) {
    return <Navigate to="/404" replace />
  }

  return (
    <div className="page-section">
      <Container>
        <nav className="breadcrumb" aria-label="مسار التنقل">
          <Link to="/">الرئيسية</Link>
          <span aria-hidden="true">/</span>
          <Link to="/news">الأخبار</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{category.name}</span>
        </nav>
        <PageTitle
          title={category.name}
          description={category.description}
        />
        <CategoryNav activeSlug={category.slug} />
        {visibleArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات في هذا التصنيف بعد.</p>
        ) : (
          <>
            <div className="listing">
              <ArticleCard
                article={visibleArticles[0]}
                variant="standard-wide"
                priority
              />
              {visibleArticles.length > 1 && (
                <div className="grid grid--3 listing__rest">
                  {visibleArticles.slice(1).map((article) => (
                    <ArticleCard key={article.slug} article={article} />
                  ))}
                </div>
              )}
            </div>
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </Container>
    </div>
  )
}
