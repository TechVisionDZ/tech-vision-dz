import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import type { Article, Author } from '../types'
import {
  getAuthorBySlug,
  getPublishedArticles,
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

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [authorRow, articleRows] = await Promise.all([
          slug ? getAuthorBySlug(slug, DEFAULT_LANGUAGE) : Promise.resolve(null),
          slug
            ? getPublishedArticles(DEFAULT_LANGUAGE)
            : Promise.resolve([]),
        ])
        if (!active) return
        setAuthor(authorRow ? mapPublicAuthor(authorRow) : null)
        setAuthorArticles(
          articleRows
            .map(mapPublicArticle)
            .filter((article) => article.author.slug === slug),
        )
      } catch {
        if (!active) return
        setAuthor(null)
        setAuthorArticles([])
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug])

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
        {authorArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات لهذا الكاتب بعد.</p>
        ) : (
          <div className="grid grid--3">
            {authorArticles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        )}
      </Container>
    </div>
  )
}
