import { articles } from '../data/mock'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'

export function NewsPage() {
  return (
    <div className="page-section">
      <Container>
        <SectionHeading
          title="جميع الأخبار"
          description="آخر المستجدات التقنية في الجزائر والعالم"
        />
        <div className="grid grid--3">
          {articles.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </Container>
    </div>
  )
}
