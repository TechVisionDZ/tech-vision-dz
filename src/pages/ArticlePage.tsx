import { Navigate, useParams } from 'react-router-dom'
import { articles } from '../data/mock'
import { ArticleView } from '../components/ArticleView'
import { Container } from '../components/Container'

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>()
  const article = articles.find((a) => a.slug === slug)

  if (!article) {
    return <Navigate to="/404" replace />
  }

  return (
    <div className="page-section">
      <Container>
        <div className="article-layout">
          <ArticleView article={article} />
        </div>
      </Container>
    </div>
  )
}
