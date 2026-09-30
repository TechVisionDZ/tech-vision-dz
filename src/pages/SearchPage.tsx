import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { PageTitle } from '../components/PageTitle'
import { Container } from '../components/Container'
import { Pagination } from '../components/Pagination'
import { Button } from '../components/Button'
import { usePagedList } from '../hooks/usePagedList'
import { PAGE_SIZE } from '../lib/pagination'
import type { Article } from '../types'
import { getPublishedArticles } from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { resolveLanguage } from '../lib/locale'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const lang = resolveLanguage(searchParams.get('lang'))
  const currentQuery = searchParams.get('q') ?? ''
  const [query, setQuery] = useState(currentQuery)
  const [allArticles, setAllArticles] = useState<Article[]>([])
  const [loadedQuery, setLoadedQuery] = useState('')
  const { page, setPage } = usePagedList({ resetOn: [currentQuery] })

  useEffect(() => {
    // Matching is done in memory over title/excerpt/category/tags, so the
    // corpus still has to be scanned to keep exact result counts. It is only
    // fetched when there is a query: without one the page renders the "enter a
    // term" state and previously downloaded every published article (bodies,
    // galleries and video metadata included) for nothing.
    if (!currentQuery.trim()) {
      return
    }
    let active = true
    async function load() {
      try {
        const rows = await getPublishedArticles(lang)
        if (active) setAllArticles(rows.map(mapPublicArticle))
      } catch {
        if (active) setAllArticles([])
      } finally {
        if (active) setLoadedQuery(currentQuery)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [currentQuery, lang])

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSearchParams(query ? { q: query } : {})
  }

  function matches(articleValue: string): boolean {
    const q = currentQuery.trim().toLowerCase()
    if (!q) return true
    return articleValue.toLowerCase().includes(q)
  }

  const hasQuery = currentQuery.trim().length > 0
  const ready = !hasQuery || loadedQuery === currentQuery
  const results = hasQuery
    ? allArticles.filter(
        (a) =>
          matches(a.title) ||
          matches(a.excerpt) ||
          matches(a.category.name) ||
          a.tags.some((t) => matches(t)),
      )
    : []

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleResults = results.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  useEffect(() => {
    if (ready && page > totalPages) setPage(totalPages)
  }, [ready, page, totalPages, setPage])

  usePageMeta({
    title: currentQuery ? `نتائج البحث: ${currentQuery}` : 'البحث',
    description: currentQuery
      ? `نتائج البحث عن "${currentQuery}" في المقالات والأخبار`
      : 'ابحث في المقالات والأخبار',
    robots: 'noindex,follow',
  })

  return (
    <div className="page-section">
      <Container>
        <PageTitle title="البحث" description="ابحث في المقالات والأخبار" />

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
        ) : visibleResults.length > 0 ? (
          <>
            <div className="grid grid--3">
              {visibleResults.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        ) : (
          <p className="empty-state">جرب البحث بكلمات أخرى.</p>
        )}
      </Container>
    </div>
  )
}
