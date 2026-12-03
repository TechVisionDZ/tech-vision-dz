import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import { Button } from '../components/Button'
import { Pagination } from '../components/Pagination'
import { usePagedList } from '../hooks/usePagedList'
import { PAGE_SIZE } from '../lib/pagination'
import type { Article, Category } from '../types'
import {
  getFeaturedArticles,
  getPublishedArticlesPage,
  getPublishedCategories,
  isValidEmail,
  markNewsletterAttempt,
  newsletterCooldownRemaining,
  subscribeNewsletter,
} from '../lib/supabase/queries'
import { mapPublicArticle, mapPublicCategory } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { resolveLanguage } from '../lib/locale'
import { useSite } from '../lib/site'
import { webSiteSchema, organizationSchema } from '../lib/seo'
import { absoluteUrl } from '../lib/origin'

export function HomePage() {
  const { settings } = useSite()
  const siteName = settings.site_name || 'TECH VISION DZ'
  const [searchParams] = useSearchParams()
  const lang = resolveLanguage(searchParams.get('lang'))
  const [articles, setArticles] = useState<Article[]>([])
  const [featuredArticles, setFeaturedArticles] = useState<Article[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [ready, setReady] = useState(false)
  const { page, setPage } = usePagedList()
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterBusy, setNewsletterBusy] = useState(false)
  const [newsletterMessage, setNewsletterMessage] = useState<{
    type: 'success' | 'info' | 'error'
    text: string
  } | null>(null)

  const handleNewsletterSubmit = async () => {
    if (newsletterBusy) {
      return
    }
    if (!isValidEmail(newsletterEmail)) {
      setNewsletterMessage({
        type: 'error',
        text: 'يرجى إدخال بريد إلكتروني صحيح.',
      })
      return
    }
    const waitMs = newsletterCooldownRemaining(newsletterEmail)
    if (waitMs > 0) {
      setNewsletterMessage({
        type: 'info',
        text: 'لقد جرّبت الاشتراك بهذا البريد مؤخراً. يرجى المحاولة بعد قليل.',
      })
      return
    }
    setNewsletterBusy(true)
    setNewsletterMessage(null)
    try {
      markNewsletterAttempt(newsletterEmail)
      const result = await subscribeNewsletter(newsletterEmail)
      if (result === 'already') {
        setNewsletterMessage({
          type: 'info',
          text: 'هذا البريد الإلكتروني مشترك في نشرتنا بالفعل.',
        })
      } else {
        setNewsletterMessage({
          type: 'success',
          text: 'تم تسجيل اشتراكك بنجاح! شكراً لانضمامك إلى نشرتنا.',
        })
        setNewsletterEmail('')
      }
    } catch {
      setNewsletterMessage({
        type: 'error',
        text: 'تعذر تسجيل الاشتراك حالياً. يرجى المحاولة لاحقاً.',
      })
    } finally {
      setNewsletterBusy(false)
    }
  }

  useEffect(() => {
    // Categories and the editor picks do not depend on ?page=, so they are
    // fetched on their own to avoid re-requesting them on every page change.
    let active = true
    async function load() {
      try {
        const [categoryRows, featuredRows] = await Promise.all([
          getPublishedCategories(lang),
          getFeaturedArticles(lang),
        ])
        if (!active) return
        setCategories(categoryRows.map(mapPublicCategory))
        setFeaturedArticles(featuredRows.map(mapPublicArticle))
      } catch {
        if (!active) return
        setCategories([])
        setFeaturedArticles([])
      }
    }
    load()
    return () => {
      active = false
    }
  }, [lang])

  useEffect(() => {
    // "أحدث الأخبار" is now a bounded page of the same newest-first ordering
    // instead of the whole corpus, so a homepage visit no longer renders one
    // cover image per published article. Same query shape as NewsPage.
    let active = true
    async function load() {
      try {
        const { items, total } = await getPublishedArticlesPage(
          lang,
          page,
          PAGE_SIZE,
        )
        if (!active) return
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
        if (page > pages) {
          setPage(pages)
          return
        }
        setArticles(items.map(mapPublicArticle))
        setTotalPages(pages)
      } catch {
        if (!active) return
        setArticles([])
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [lang, page, setPage])

  usePageMeta({
    title: 'الرئيسية',
    description: 'أحدث أخبار التكنولوجيا والرقمية في الجزائر والعالم العربي',
    canonicalPath: '/',
    jsonLd: [
      webSiteSchema({ name: siteName, url: absoluteUrl('/') }),
      organizationSchema(
        siteName,
        absoluteUrl('/'),
        absoluteUrl('/favicon.png'),
      ),
    ],
  })

  if (!ready) {
    return (
      <section className="page-section">
        <Container>
          <p className="empty-state">جاري التحميل...</p>
        </Container>
      </section>
    )
  }

  // The lead is the editor's newest pick. `featured` is the only real editorial
  // signal the public data exposes (articles.featured), so it now drives the
  // hero instead of the always-false client-side `hero` flag that made the
  // section silently fall back to the newest article. If nothing is featured we
  // still lead with the newest published article.
  const hero = featuredArticles[0] ?? articles[0]
  // Each story is shown once: the lead, then editor picks, then the rail, and
  // only what is left feeds "آخر الأخبار". Previously the rail reused
  // `latest.slice(0, 4)` and those same four cards reappeared in the grid below.
  const picks = featuredArticles.filter((article) => article.slug !== hero?.slug)
  const pickSlugs = new Set(picks.map((article) => article.slug))
  const latestPool = articles.filter(
    (article) => article.slug !== hero?.slug && !pickSlugs.has(article.slug),
  )
  // The rail takes at most half the pool (max four), so a short feed cannot
  // drain the grid and leave one lonely card under a full rail.
  const railCount = Math.min(4, Math.floor(latestPool.length / 2))
  const railItems = latestPool.slice(0, railCount)
  const latest = latestPool.slice(railCount)

  return (
    <>
      <section className="hero-section" aria-label="أهم الأخبار">
        <Container>
          <div className="masthead">
            <div className="masthead__identity">
              <p className="masthead__eyebrow">منصة تقنية جزائرية</p>
              <h1 className="masthead__title">{siteName}</h1>
            </div>
            {settings.tagline && (
              <p className="masthead__tagline">{settings.tagline}</p>
            )}
          </div>
          {hero ? (
            <div className="hero-editorial">
              <ArticleCard
                article={hero}
                variant="featured"
                priority
                headingLevel={2}
              />
              {railItems.length > 0 && (
                <aside className="hero-rail">
                  <h2 className="hero-rail__title">آخر المستجدات</h2>
                  <div className="hero-rail__list">
                    {railItems.map((article) => (
                      <ArticleCard
                        key={article.slug}
                        article={article}
                        variant="text"
                      />
                    ))}
                  </div>
                </aside>
              )}
            </div>
          ) : (
            <p className="empty-state">لا توجد مقالات منشورة بعد.</p>
          )}
        </Container>
      </section>

      {picks.length > 0 && (
        <section className="page-section page-section--alt">
          <Container>
            <SectionHeading
              title="مختارات التحرير"
              description="قصص مختارة بعناية من فريق التحرير"
            />
            {picks.length > 1 ? (
              <div className="featured-grid">
                <ArticleCard article={picks[0]} variant="standard-wide" />
                <div className="featured-grid__stack">
                  {picks.slice(1, 3).map((article) => (
                    <ArticleCard key={article.slug} article={article} />
                  ))}
                </div>
              </div>
            ) : (
              <ArticleCard article={picks[0]} variant="standard-wide" />
            )}
          </Container>
        </section>
      )}

      <section className="page-section">
        <Container>
          <SectionHeading title="آخر الأخبار" description="أحدث التقارير والمقالات" />
          {latest.length > 0 ? (
            <div className="grid grid--3">
              {latest.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>
          ) : (
            <p className="empty-state">لا توجد مقالات منشورة بعد.</p>
          )}
          {totalPages > 1 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </Container>
      </section>

      <section className="page-section">
        <Container>
          <SectionHeading title="التصنيفات" description="تصفح المحتوى حسب الاهتمام" />
          {categories.length > 0 ? (
            <div className="grid grid--4">
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  to={`/category/${category.slug}`}
                  className="category-card card"
                >
                  <h3 className="category-card__name">{category.name}</h3>
                  <p className="category-card__description">
                    {category.description}
                  </p>
                  <span className="category-card__arrow" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="empty-state">لا توجد تصنيفات بعد.</p>
          )}
        </Container>
      </section>

      <section className="newsletter">
        <Container>
          <div className="newsletter__card card">
            <div className="newsletter__text">
              <span className="newsletter__label">نشرة تقنية</span>
              <h2 className="newsletter__title">اشترك في نشرتنا البريدية</h2>
              <p className="newsletter__description">
                احصل على آخر أخبار التكنولوجيا مباشرة إلى بريدك الإلكتروني.
              </p>
            </div>
            <form
              className="newsletter__form"
              onSubmit={(e) => {
                e.preventDefault()
                void handleNewsletterSubmit()
              }}
            >
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                aria-label="البريد الإلكتروني"
                placeholder="بريدك الإلكتروني"
                className="newsletter__input"
                dir="ltr"
              />
              <Button type="submit" disabled={newsletterBusy}>
                {newsletterBusy ? 'جاري الاشتراك...' : 'اشتراك'}
              </Button>
            </form>
            {newsletterMessage && (
              <p
                className={`newsletter__message newsletter__message--${newsletterMessage.type}`}
                role={newsletterMessage.type === 'error' ? 'alert' : 'status'}
              >
                {newsletterMessage.text}
              </p>
            )}
          </div>
        </Container>
      </section>
    </>
  )
}
