import { Navigate, useParams } from 'react-router-dom'
import { articles, authors } from '../data/mock'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'

export function AuthorPage() {
  const { slug } = useParams<{ slug: string }>()
  const author = authors.find((a) => a.slug === slug)

  if (!author) {
    return <Navigate to="/404" replace />
  }

  const authorArticles = articles.filter((a) => a.author.slug === slug)

  return (
    <div className="page-section">
      <Container>
        <section className="author-profile card">
          <div className="author-profile__info">
            <h1 className="author-profile__name">{author.name}</h1>
            <p className="author-profile__role">{author.role}</p>
            <p className="author-profile__bio">{author.bio}</p>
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
