import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import { Button } from '../components/Button'
import type { Article } from '../types'
import { getPublishedArticles } from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { resolveLanguage } from '../lib/locale'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const lang = resolveLanguage(searchParams.get('lang'))
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [allArticles, setAllArticles] = useState<Article[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const rows = await getPublishedArticles(lang)
        if (active) setAllArticles(rows.map(mapPublicArticle))
      } catch {
        if (active) setAllArticles([])
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [lang])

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

  const results = allArticles.filter(
    (a) =>
      matches(a.title) ||
      matches(a.excerpt) ||
      matches(a.category.name) ||
      a.tags.some((t) => matches(t)),
  )

  usePageMeta({
    title: currentQuery ? `نتائج البحث: ${currentQuery}` : 'البحث',
    description: currentQuery
      ? `نتائج البحث عن "${currentQuery}" في المقالات والأخبار`
      : 'ابحث في المقالات والأخبار',
    canonicalPath: `/search${currentQuery ? `?q=${encodeURIComponent(currentQuery)}` : ''}`,
  })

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

        {!ready ? (
          <p className="search-results-info">جاري التحميل...</p>
        ) : currentQuery ? (
          <p className="search-results-info">
            {results.length
              ? `${results.length} نتيجة لـ "${currentQuery}"`
              : `لا توجد نتائج لـ "${currentQuery}"`}
          </p>
        ) : (
          <p className="search-results-info">أدخل كلمة للبحث في المقالات.</p>
        )}

        {!ready ? (
          <p className="empty-state">جاري التحميل...</p>
        ) : results.length > 0 ? (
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
