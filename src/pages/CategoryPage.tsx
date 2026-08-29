import { Navigate, useParams } from 'react-router-dom'
import { articles, categories } from '../data/mock'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const category = categories.find((c) => c.slug === slug)

  if (!category) {
    return <Navigate to="/404" replace />
  }

  const categoryArticles = articles.filter((a) => a.category.slug === slug)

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
