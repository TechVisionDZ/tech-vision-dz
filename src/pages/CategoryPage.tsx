import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import type { Article, Category } from '../types'
import {
  getPublishedArticlesByCategory,
  getPublishedCategoryBySlug,
} from '../lib/supabase/queries'
import { mapPublicArticle, mapPublicCategory } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'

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
          slug ? getPublishedCategoryBySlug(slug, 'ar') : Promise.resolve(null),
          slug
            ? getPublishedArticlesByCategory(slug, 'ar')
            : Promise.resolve([]),
        ])
        if (!active) return
        setCategory(categoryRow ? mapPublicCategory(categoryRow) : null)
        setCategoryArticles(articleRows.map(mapPublicArticle))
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
        <SectionHeading
          title={category.name}
          description={category.description}
        />
        {categoryArticles.length === 0 ? (
          <p className="empty-state">لا توجد مقالات في هذا التصنيف بعد.</p>
        ) : (
          <div className="grid grid--3">
            {categoryArticles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        )}
      </Container>
    </div>
  )
}
