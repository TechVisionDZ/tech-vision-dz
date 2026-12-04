import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import { Pagination } from '../components/Pagination'
import { usePagedList } from '../hooks/usePagedList'
import { PAGE_SIZE } from '../lib/pagination'
import type { Article, Author } from '../types'
import {
  getAuthorBySlug,
  getPublishedArticlesByAuthorPage,
} from '../lib/supabase/queries'
import { mapPublicArticle, mapPublicAuthor } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { personSchema, breadcrumbSchema } from '../lib/seo'
import { DEFAULT_LANGUAGE } from '../lib/locale'

function AuthorAvatar({ author }: { author: Author }) {
  const [failed, setFailed] = useState(false)
  if (author.avatarUrl && !failed) {
    return (
      <img
        className="author-profile__avatar"
        src={author.avatarUrl}
        alt={author.name}
        width={80}
        height={80}
        onError={() => setFailed(true)}
      />
    )
  }
  return (
    <span className="author-profile__avatar author-profile__avatar--placeholder">
      {author.name.slice(0, 1)}
    </span>
  )
}

// Keyed by the request that produced them, so readiness is derived rather than
// assigned: no reset-and-set cascade, and a response only counts once it matches
// the slug/page currently on screen.
interface AuthorHeader {
  key: string
  value: Author | null
}

interface AuthorList {
  key: string
  page: number
  items: Article[]
  total: number
}

export function AuthorPage() {
  const { slug } = useParams<{ slug: string }>()
  const [header, setHeader] = useState<AuthorHeader | null>(null)
  const [list, setList] = useState<AuthorList | null>(null)
  const { page, setPage } = usePagedList({ resetOn: [slug] })
  // An empty key means the route supplied no slug, which is a 404 rather than a
  // load, so both requests are considered settled.
  const key = slug ?? ''
  const headerReady = key === '' || header?.key === key
  const listReady = key === '' || (list?.key === key && list.page === page)
  // The placeholder stays up until both requests settle, matching the previous
  // single-Promise.all behavior.
  const ready = headerReady && listReady
  const author = header?.key === key ? header.value : null
  const listMatches = list?.key === key && list.page === page
  const visibleArticles = listMatches ? list.items : []
  const total = listMatches ? list.total : 0

  // The author profile (avatar, bio, SEO) depends on the slug only, so paging
  // through articles does not refetch it.
  useEffect(() => {
    if (!slug) return
    let active = true
    const requestKey = slug
    async function load() {
      try {
        const authorRow = await getAuthorBySlug(requestKey, DEFAULT_LANGUAGE)
        if (!active) return
        setHeader({
          key: requestKey,
          value: authorRow ? mapPublicAuthor(authorRow) : null,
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
        const result = await getPublishedArticlesByAuthorPage(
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
    author
      ? {
          title: author.name,
          description: author.bio || undefined,
          canonicalPath: `/author/${author.slug}`,
          prevPath:
            safePage > 1
              ? safePage === 2
                ? `/author/${author.slug}`
                : `/author/${author.slug}?page=${safePage - 1}`
              : undefined,
          nextPath:
            safePage < totalPages
              ? `/author/${author.slug}?page=${safePage + 1}`
              : undefined,
          jsonLd: [
            personSchema(author),
            breadcrumbSchema([
              { name: 'الرئيسية', path: '/' },
              { name: author.name, path: `/author/${author.slug}` },
            ]),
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

  if (!author) {
    return <Navigate to="/404" replace />
  }

  return (
    <div className="page-section">
      <Container>
        <section className="author-profile card">
          <AuthorAvatar author={author} />
          <div className="author-profile__info">
            <h1 className="author-profile__name">{author.name}</h1>
            {author.role && (
              <p className="author-profile__role">{author.role}</p>
            )}
            {author.bio && <p className="author-profile__bio">{author.bio}</p>}
          </div>
        </section>

        <SectionHeading title={`مقالات ${author.name}`} />
        {visibleArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات لهذا الكاتب بعد.</p>
        ) : (
          <>
            <div className="grid grid--3">
              {visibleArticles.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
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
