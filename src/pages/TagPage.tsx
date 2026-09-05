import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { PageTitle } from '../components/PageTitle'
import { Container } from '../components/Container'
import type { Article } from '../types'
import type { PublicTag } from '../lib/supabase/types'
import {
  getPublishedArticles,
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

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [tagRow, articleRows] = await Promise.all([
          slug ? getPublishedTagBySlug(slug, DEFAULT_LANGUAGE) : Promise.resolve(null),
          slug
            ? getPublishedArticles(DEFAULT_LANGUAGE)
            : Promise.resolve([]),
        ])
        if (!active) return
        setTag(tagRow)
        setTagArticles(
          articleRows
            .map(mapPublicArticle)
            .filter((article) =>
              article.tagLinks?.some((tag) => tag.slug === slug),
            ),
        )
      } catch {
        if (!active) return
        setTag(null)
        setTagArticles([])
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
        {tagArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات تحت هذا الوسم بعد.</p>
        ) : (
          <div className="listing">
            <ArticleCard article={tagArticles[0]} variant="standard-wide" />
            {tagArticles.length > 1 && (
              <div className="grid grid--3 listing__rest">
                {tagArticles.slice(1).map((article) => (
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