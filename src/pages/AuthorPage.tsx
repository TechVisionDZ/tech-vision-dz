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
  getPublishedArticlesByAuthor,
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

export function AuthorPage() {
  const { slug } = useParams<{ slug: string }>()
  const [author, setAuthor] = useState<Author | null>(null)
  const [authorArticles, setAuthorArticles] = useState<Article[]>([])
  const [ready, setReady] = useState(false)
  const { page, setPage } = usePagedList({ resetOn: [slug] })

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [authorRow, articleRows] = await Promise.all([
          slug ? getAuthorBySlug(slug, DEFAULT_LANGUAGE) : Promise.resolve(null),
          slug
            ? getPublishedArticlesByAuthor(slug, DEFAULT_LANGUAGE)
            : Promise.resolve([]),
        ])
        if (!active) return
        setAuthor(authorRow ? mapPublicAuthor(authorRow) : null)
        setAuthorArticles(articleRows.map(mapPublicArticle))
        setReady(true)
      } catch {
        if (!active) return
        setAuthor(null)
        setAuthorArticles([])
        setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug])

  const totalPages = Math.max(1, Math.ceil(authorArticles.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleArticles = authorArticles.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  useEffect(() => {
    if (ready && page > totalPages) setPage(totalPages)
  }, [ready, page, totalPages, setPage])

  usePageMeta(
    author
      ? {
          title: author.name,
          description: author.bio || undefined,
          canonicalPath: `/author/${author.slug}`,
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
