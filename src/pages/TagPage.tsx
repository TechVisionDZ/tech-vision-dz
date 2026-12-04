import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { PageTitle } from '../components/PageTitle'
import { Container } from '../components/Container'
import { Pagination } from '../components/Pagination'
import { usePagedList } from '../hooks/usePagedList'
import { PAGE_SIZE } from '../lib/pagination'
import type { Article } from '../types'
import type { PublicTag } from '../lib/supabase/types'
import {
  getPublishedArticlesByTagPage,
  getPublishedTagBySlug,
} from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { breadcrumbSchema } from '../lib/seo'
import { DEFAULT_LANGUAGE } from '../lib/locale'

// Keyed by the request that produced them, so readiness is derived rather than
// assigned: no reset-and-set cascade, and a response only counts once it matches
// the slug/page currently on screen.
interface TagHeader {
  key: string
  value: PublicTag | null
}

interface TagList {
  key: string
  page: number
  items: Article[]
  total: number
}

export function TagPage() {
  const { slug } = useParams<{ slug: string }>()
  const [header, setHeader] = useState<TagHeader | null>(null)
  const [list, setList] = useState<TagList | null>(null)
  const { page, setPage } = usePagedList({ resetOn: [slug] })
  // An empty key means the route supplied no slug, which is a 404 rather than a
  // load, so both requests are considered settled.
  const key = slug ?? ''
  const headerReady = key === '' || header?.key === key
  const listReady = key === '' || (list?.key === key && list.page === page)
  // The placeholder stays up until both requests settle, matching the previous
  // single-Promise.all behavior.
  const ready = headerReady && listReady
  const tag = header?.key === key ? header.value : null
  const listMatches = list?.key === key && list.page === page
  const visibleArticles = listMatches ? list.items : []
  const total = listMatches ? list.total : 0

  // The tag header (label, SEO) depends on the slug only, so paging through
  // articles does not refetch it.
  useEffect(() => {
    if (!slug) return
    let active = true
    const requestKey = slug
    async function load() {
      try {
        const tagRow = await getPublishedTagBySlug(requestKey, DEFAULT_LANGUAGE)
        if (!active) return
        setHeader({ key: requestKey, value: tagRow })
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

  // Filtering, counting and the 12-row window all happen in Postgres. Tag
  // matching stays EXISTS-based in SQL, so an article carrying several matching
  // tags is still exactly one card.
  useEffect(() => {
    if (!slug) return
    let active = true
    const requestKey = slug
    async function load() {
      try {
        const result = await getPublishedArticlesByTagPage(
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
    tag
      ? {
          title: tag.label,
          description: `أخبار ومقالات حول ${tag.label} على TECH VISION DZ`,
          canonicalPath: `/tag/${tag.slug}`,
          prevPath:
            safePage > 1
              ? safePage === 2
                ? `/tag/${tag.slug}`
                : `/tag/${tag.slug}?page=${safePage - 1}`
              : undefined,
          nextPath:
            safePage < totalPages
              ? `/tag/${tag.slug}?page=${safePage + 1}`
              : undefined,
          jsonLd: breadcrumbSchema([
            { name: 'الرئيسية', path: '/' },
            { name: tag.label, path: `/tag/${tag.slug}` },
          ]),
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

  if (!tag) {
    return <Navigate to="/404" replace />
  }

  return (
    <div className="page-section">
      <Container>
        <PageTitle title={tag.label} />
        {visibleArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات تحت هذا الوسم بعد.</p>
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
