import { useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { articles } from '../data/mock'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import { Button } from '../components/Button'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSearchParams(query ? { q: query } : {})
  }

  const currentQuery = searchParams.get('q') ?? ''

  function matches(articleValue: string): boolean {
    const q = currentQuery.trim().toLowerCase()
    if (!q) return true
    return articleValue.toLowerCase().includes(q)
  }

  const results = articles.filter(
    (a) =>
      matches(a.title) ||
      matches(a.excerpt) ||
      matches(a.category.name) ||
      a.tags.some((t) => matches(t)),
  )

  return (
    <div className="page-section">
      <Container>
        <SectionHeading title="البحث" description="ابحث في المقالات والأخبار" />

        <form className="search-form" onSubmit={handleSubmit} role="search">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن مقالات..."
            aria-label="البحث في المقالات"
            className="search-form__input"
          />
          <Button type="submit">بحث</Button>
        </form>

        {currentQuery ? (
          <p className="search-results-info">
            {results.length
              ? `${results.length} نتيجة لـ "${currentQuery}"`
              : `لا توجد نتائج لـ "${currentQuery}"`}
          </p>
        ) : (
          <p className="search-results-info">أدخل كلمة للبحث في المقالات.</p>
        )}

        {results.length > 0 ? (
          <div className="grid grid--3">
            {results.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        ) : (
          <p className="empty-state">جرب البحث بكلمات أخرى.</p>
        )}
      </Container>
    </div>
  )
}
