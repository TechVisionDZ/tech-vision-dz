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
  getPublishedArticlesByTag,
  getPublishedTagBySlug,
} from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { breadcrumbSchema } from '../lib/seo'
import { DEFAULT_LANGUAGE } from '../lib/locale'

export function TagPage() {
  const { slug } = useParams<{ slug: string }>()
  const [tag, setTag] = useState<PublicTag | null>(null)
  const [tagArticles, setTagArticles] = useState<Article[]>([])
  const [ready, setReady] = useState(false)
  const { page, setPage } = usePagedList({ resetOn: [slug] })

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [tagRow, articleRows] = await Promise.all([
          slug ? getPublishedTagBySlug(slug, DEFAULT_LANGUAGE) : Promise.resolve(null),
          slug
            ? getPublishedArticlesByTag(slug, DEFAULT_LANGUAGE)
            : Promise.resolve([]),
        ])
        if (!active) return
        setTag(tagRow)
        setTagArticles(articleRows.map(mapPublicArticle))
        setReady(true)
      } catch {
        if (!active) return
        setTag(null)
        setTagArticles([])
        setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug])

  const totalPages = Math.max(1, Math.ceil(tagArticles.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleArticles = tagArticles.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  useEffect(() => {
    if (ready && page > totalPages) setPage(totalPages)
  }, [ready, page, totalPages, setPage])

  usePageMeta(
    tag
      ? {
          title: tag.label,
          description: `أخبار ومقالات حول ${tag.label} على TECH VISION DZ`,
          canonicalPath: `/tag/${tag.slug}`,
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
              <ArticleCard article={visibleArticles[0]} variant="standard-wide" />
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