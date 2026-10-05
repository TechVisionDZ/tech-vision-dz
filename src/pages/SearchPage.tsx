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
import { searchPublishedArticles } from '../lib/supabase/queries'
import { mapPublicArticle } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { resolveLanguage } from '../lib/locale'

// One resolved page of search results, tagged with the inputs that produced it
// so a response for a superseded (query, language, page) is never rendered.
interface SearchPageResults {
  query: string
  lang: string
  page: number
  items: Article[]
  total: number
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const lang = resolveLanguage(searchParams.get('lang'))
  const currentQuery = searchParams.get('q') ?? ''
  const [query, setQuery] = useState(currentQuery)
  const [results, setResults] = useState<SearchPageResults | null>(null)
  const { page, setPage } = usePagedList({ resetOn: [currentQuery] })

  const trimmedQuery = currentQuery.trim()
  const hasQuery = trimmedQuery.length > 0

  useEffect(() => {
    // Filtering and pagination happen in Postgres (search_published_articles),
    // which matches the same four fields as the old in-memory filter and
    // returns only the requested page of lean cards, so the published corpus is
    // never downloaded. No query means no request: the page renders its "enter a
    // term" state without touching the database.
    if (!hasQuery) {
      return
    }
    let active = true
    async function load() {
      try {
        const result = await searchPublishedArticles(
          trimmedQuery,
          lang,
          page,
          PAGE_SIZE,
        )
        if (active) {
          setResults({
            query: trimmedQuery,
            lang,
            page,
            items: result.items.map(mapPublicArticle),
            total: result.total,
          })
        }
      } catch {
        if (active) setResults({ query: trimmedQuery, lang, page, items: [], total: 0 })
      }
    }
    load()
    return () => {
      active = false
    }
  }, [hasQuery, trimmedQuery, lang, page])

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSearchParams(query ? { q: query } : {})
  }

  const ready =
    !hasQuery ||
    (results !== null &&
      results.query === trimmedQuery &&
      results.lang === lang &&
      results.page === page)
  const total = ready ? (results?.total ?? 0) : 0
  const visibleResults = ready ? (results?.items ?? []) : []
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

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
            {total
              ? `${total} نتيجة لـ "${currentQuery}"`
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
