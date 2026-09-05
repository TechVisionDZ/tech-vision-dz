import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { PageTitle } from '../components/PageTitle'
import { Container } from '../components/Container'
import type { Article, Category } from '../types'
import {
  getPublishedArticles,
  getPublishedCategoryBySlug,
} from '../lib/supabase/queries'
import { mapPublicArticle, mapPublicCategory } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { categoryBreadcrumb } from '../lib/seo'
import { DEFAULT_LANGUAGE } from '../lib/locale'

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const [category, setCategory] = useState<Category | null>(null)
  const [categoryArticles, setCategoryArticles] = useState<Article[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [categoryRow, articleRows] = await Promise.all([
          slug ? getPublishedCategoryBySlug(slug, DEFAULT_LANGUAGE) : Promise.resolve(null),
          slug
            ? getPublishedArticles(DEFAULT_LANGUAGE)
            : Promise.resolve([]),
        ])
        if (!active) return
        setCategory(categoryRow ? mapPublicCategory(categoryRow) : null)
        setCategoryArticles(
          articleRows
            .map(mapPublicArticle)
            .filter((article) => article.category.slug === slug),
        )
      } catch {
        if (!active) return
        setCategory(null)
        setCategoryArticles([])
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
    category
      ? {
          title: category.name,
          description: category.description || undefined,
          canonicalPath: `/category/${category.slug}`,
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
        <PageTitle
          title={category.name}
          description={category.description}
        />
        {categoryArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات في هذا التصنيف بعد.</p>
        ) : (
          <div className="listing">
            <ArticleCard article={categoryArticles[0]} variant="standard-wide" />
            {categoryArticles.length > 1 && (
              <div className="grid grid--3 listing__rest">
                {categoryArticles.slice(1).map((article) => (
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
