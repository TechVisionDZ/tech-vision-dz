import { articles, categories } from '../data/mock'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import { Button } from '../components/Button'

export function HomePage() {
  const hero = articles.find((a) => a.hero) ?? articles[0]
  const featured = articles.filter((a) => a.featured)
  const trending = articles.filter((a) => a.trending)
  const latest = articles.filter((a) => a.slug !== hero.slug)

  return (
    <>
      <section className="hero-section">
        <Container>
          <div className="hero-grid">
            <ArticleCard article={hero} variant="featured" />
            <div className="hero-side">
              {featured.slice(1, 3).map((article) => (
                <ArticleCard
                  key={article.slug}
                  article={article}
                  variant="compact"
                />
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="page-section">
        <Container>
          <SectionHeading title="آخر الأخبار" description="أحدث التقارير والمقالات" />
          <div className="grid grid--3">
            {latest.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        </Container>
      </section>

      <section className="page-section page-section--alt">
        <Container>
          <SectionHeading
            title="الأكثر رواجاً"
            description="المقالات الأكثر قراءة هذا الأسبوع"
          />
          <div className="trending-list">
            {trending.map((article) => (
              <ArticleCard
                key={article.slug}
                article={article}
                variant="horizontal"
              />
            ))}
          </div>
        </Container>
      </section>

      <section className="page-section">
        <Container>
          <SectionHeading title="التصنيفات" description="تصفح المحتوى حسب الاهتمام" />
          <div className="grid grid--4">
            {categories.map((category) => (
              <a
                key={category.slug}
                href={`/category/${category.slug}`}
                className="category-card card"
              >
                <h3 className="category-card__name">{category.name}</h3>
                <p className="category-card__description">
                  {category.description}
                </p>
              </a>
            ))}
          </div>
        </Container>
      </section>

      <section className="newsletter">
        <Container>
          <div className="newsletter__card card">
            <h2 className="newsletter__title">اشترك في نشرتنا البريدية</h2>
            <p className="newsletter__description">
              احصل على آخر أخبار التكنولوجيا مباشرة إلى بريدك الإلكتروني.
            </p>
            <form
              className="newsletter__form"
              onSubmit={(e) => e.preventDefault()}
            >
              <input
                type="email"
                required
                placeholder="بريدك الإلكتروني"
                aria-label="البريد الإلكتروني"
                className="newsletter__input"
              />
              <Button type="submit">اشتراك</Button>
            </form>
          </div>
        </Container>
      </section>
    </>
  )
}
