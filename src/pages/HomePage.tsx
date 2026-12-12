import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import { Button } from '../components/Button'
import { Pagination } from '../components/Pagination'
import { usePagedList } from '../hooks/usePagedList'
import { HOME_PAGE_SIZE } from '../lib/pagination'
import type { Article, Category } from '../types'
import {
  getFeaturedArticles,
  getHomepageArticlesPage,
  getPinnedArticles,
  getPublishedCategories,
  isValidEmail,
  markNewsletterAttempt,
  newsletterCooldownRemaining,
  subscribeNewsletter,
} from '../lib/supabase/queries'
import {
  mapPublicArticle,
  mapPublicCategory,
  normalizeReadingTimeMinutes,
} from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'
import { resolveLanguage } from '../lib/locale'
import { useSite } from '../lib/site'
import { webSiteSchema, organizationSchema } from '../lib/seo'
import { absoluteUrl } from '../lib/origin'
import { PollWidget } from '../components/PollWidget'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readPrerenderedHero(): Article | null {
  const element = document.getElementById('home-hero-data')
  if (!element?.textContent) return null

  let value: unknown
  try {
    value = JSON.parse(element.textContent)
  } catch (error) {
    console.error('Unable to parse the prerendered homepage hero.', error)
    return null
  }

  if (!isRecord(value) || !isRecord(value.author) || !isRecord(value.category)) {
    return null
  }
  const { author, category } = value
  if (
    typeof value.id !== 'string' ||
    typeof value.slug !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.excerpt !== 'string' ||
    typeof value.coverImage !== 'string' ||
    typeof author.slug !== 'string' ||
    typeof author.name !== 'string' ||
    typeof category.slug !== 'string' ||
    typeof category.name !== 'string'
  ) {
    return null
  }

  return {
    id: value.id,
    slug: value.slug,
    title: value.title,
    excerpt: value.excerpt,
    coverImage: value.coverImage,
    category: { slug: category.slug, name: category.name, description: '' },
    author: { slug: author.slug, name: author.name, role: '', bio: '' },
    publishedAt: '',
    tags: [],
    readingTimeMinutes: normalizeReadingTimeMinutes(value.readingTimeMinutes),
    featured: true,
    content: [],
  }
}

// Deterministic, stable "editorial mix" that interleaves newer and older items
// without dropping or duplicating anything. It walks the list from both ends so
// each page shows a fresh blend while pagination stays stable for a given page.
function mixEditorial<T>(items: T[]): T[] {
  if (items.length < 4) return items
  const result: T[] = []
  let left = 0
  let right = items.length - 1
  let takeLeft = 2
  let takeRight = 1
  while (left <= right) {
    for (let i = 0; i < takeLeft && left <= right; i += 1) result.push(items[left++])
    for (let i = 0; i < takeRight && left <= right; i += 1) result.push(items[right--])
    // gentle rhythm shift, deterministic
    takeLeft = takeLeft === 2 ? 1 : 2
    takeRight = takeRight === 1 ? 2 : 1
  }
  return result
}

export function HomePage() {
  const { settings } = useSite()
  const siteName = settings.site_name || 'TECH VISION DZ'
  const [searchParams] = useSearchParams()
  const lang = resolveLanguage(searchParams.get('lang'))
  const prerenderedHero = useMemo(
    () => (lang === 'arq' ? readPrerenderedHero() : null),
    [lang],
  )
  const [articles, setArticles] = useState<Article[]>([])
  const [featuredArticles, setFeaturedArticles] = useState<Article[]>([])
  const [pinnedArticles, setPinnedArticles] = useState<Article[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const { page, setPage } = usePagedList()
  const feedRequestKey = `${lang}:${page}`
  const [loadedFeedRequestKey, setLoadedFeedRequestKey] = useState<string | null>(
    null,
  )
  const [loadedFeaturedLanguage, setLoadedFeaturedLanguage] = useState<
    string | null
  >(null)
  const ready =
    loadedFeedRequestKey === feedRequestKey && loadedFeaturedLanguage === lang
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterBusy, setNewsletterBusy] = useState(false)
  const [newsletterMessage, setNewsletterMessage] = useState<{
    type: 'success' | 'info' | 'error'
    text: string
  } | null>(null)

  const handleNewsletterSubmit = async () => {
    if (newsletterBusy) return
    if (!isValidEmail(newsletterEmail)) {
      setNewsletterMessage({ type: 'error', text: 'يرجى إدخال بريد إلكتروني صحيح.' })
      return
    }
    const waitMs = newsletterCooldownRemaining(newsletterEmail)
    if (waitMs > 0) {
      setNewsletterMessage({ type: 'info', text: 'لقد أرسلت طلب اشتراك مؤخراً. يرجى المحاولة بعد قليل.' })
      return
    }
    setNewsletterBusy(true)
    setNewsletterMessage(null)
    try {
      markNewsletterAttempt(newsletterEmail)
      const result = await subscribeNewsletter(newsletterEmail)
      if (result === 'already') {
        setNewsletterMessage({ type: 'info', text: 'هذا البريد الإلكتروني مشترك بالفعل في نشرتنا.' })
      } else {
        setNewsletterMessage({ type: 'success', text: 'تم تسجيل اشتراكك بنجاح. شكراً لانضمامك إلينا.' })
        setNewsletterEmail('')
      }
    } catch {
      setNewsletterMessage({ type: 'error', text: 'تعذر تسجيل الاشتراك حالياً. يرجى المحاولة لاحقاً.' })
    } finally {
      setNewsletterBusy(false)
    }
  }

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [categoryRows, featuredRows, pinnedRows] = await Promise.all([
          getPublishedCategories(lang),
          getFeaturedArticles(lang),
          getPinnedArticles(lang),
        ])
        if (!active) return
        setCategories(categoryRows.map(mapPublicCategory))
        setFeaturedArticles(featuredRows.map(mapPublicArticle))
        setPinnedArticles(pinnedRows.map(mapPublicArticle))
      } catch {
        if (!active) return
        setCategories([])
        setFeaturedArticles([])
        setPinnedArticles([])
      } finally {
        if (active) setLoadedFeaturedLanguage(lang)
      }
    }
    load()
    return () => { active = false }
  }, [lang])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const { items, total } = await getHomepageArticlesPage(lang, page, HOME_PAGE_SIZE)
        if (!active) return
        const pages = Math.max(1, Math.ceil(total / HOME_PAGE_SIZE))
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
        if (active) setLoadedFeedRequestKey(feedRequestKey)
      }
    }
    load()
    return () => { active = false }
  }, [feedRequestKey, lang, page, setPage])

  usePageMeta({
    title: 'الرئيسية',
    description: 'آخر أخبار التكنولوجيا والتحليل في الجزائر والعالم العربي',
    canonicalPath: '/',
    jsonLd: [
      webSiteSchema({ name: siteName, url: absoluteUrl('/') }),
      organizationSchema(siteName, absoluteUrl('/'), absoluteUrl('/favicon.png')),
    ],
  })

  if (!ready) {
    if (prerenderedHero) {
      return (
        <section className="hero-section" aria-label="أحدث المقالات">
          <Container>
            <div className="masthead">
              <div className="masthead__identity">
                <p className="section-eyebrow">منصة تقنية جزائرية</p>
                <h1 className="masthead__title">{siteName}</h1>
              </div>
              {settings.tagline && <p className="masthead__tagline">{settings.tagline}</p>}
            </div>
            <div className="hero-editorial">
              <ArticleCard article={prerenderedHero} variant="featured" priority headingLevel={2} />
            </div>
          </Container>
        </section>
      )
    }
    return (
      <section className="hero-section" aria-label="أحدث المقالات">
        <Container>
          <div className="masthead">
            <div className="masthead__identity">
              <p className="section-eyebrow">منصة تقنية جزائرية</p>
              <h1 className="masthead__title">{siteName}</h1>
            </div>
          </div>
          <div className="hero-editorial">
            <article className="article-card" data-variant="featured" aria-hidden="true">
              <div className="article-card__media home-hero-skeleton">
                <span className="home-hero-skeleton__shimmer" />
              </div>
              <div className="article-card__body home-hero-skeleton__body">
                <span className="home-hero-skeleton__line home-hero-skeleton__line--short" />
                <span className="home-hero-skeleton__line" />
                <span className="home-hero-skeleton__line home-hero-skeleton__line--medium" />
              </div>
            </article>
          </div>
        </Container>
      </section>
    )
  }

  const pinnedSlugs = new Set(pinnedArticles.map((article) => article.slug))
  const featuredPool = featuredArticles.filter(
    (article) => !pinnedSlugs.has(article.slug),
  )
  const articlePool = articles.filter((article) => !pinnedSlugs.has(article.slug))
  const hero = featuredPool[0] ?? articlePool[0]
  const picks = featuredPool.filter((article) => article.slug !== hero?.slug)
  // Only the picked stories that the section actually renders are removed from
  // the latest feed. Featured stories beyond these three stay in the feed, so a
  // larger homepage page really shows more articles instead of dropping them.
  const shownPicks = picks.slice(0, 3)
  const pickSlugs = new Set(shownPicks.map((article) => article.slug))
  const latestPool = articlePool.filter(
    (article) => article.slug !== hero?.slug && !pickSlugs.has(article.slug),
  )
  const railCount = Math.min(4, Math.floor(latestPool.length / 2))
  const railItems = latestPool.slice(0, railCount)
  const remaining = latestPool.slice(railCount)
  const mixed = mixEditorial(remaining)

  return (
    <>
      <section className="hero-section" aria-label="أحدث المقالات">
        <Container>
          <div className="masthead">
            <div className="masthead__identity">
              <p className="section-eyebrow">منصة تقنية جزائرية</p>
              <h1 className="masthead__title">{siteName}</h1>
              {settings.tagline && <p className="masthead__lede">{settings.tagline}</p>}
            </div>
            <div className="masthead__aside">
              <span className="masthead__meta">{new Date().toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
          {hero ? (
            <div className="hero-editorial">
              <ArticleCard article={hero} variant="featured" priority headingLevel={2} />
              {railItems.length > 0 && (
                <aside className="hero-rail">
                  <div className="hero-rail__head">
                    <h2 className="hero-rail__title">أحدث المختارات</h2>
                    <span className="hero-rail__count">{railItems.length}</span>
                  </div>
                  <div className="hero-rail__list">
                    {railItems.map((article, index) => (
                      <div key={article.slug} className="hero-rail__item">
                        <span className="hero-rail__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                        <ArticleCard article={article} variant="text" />
                      </div>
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

      {pinnedArticles.length > 0 && (
        <section className="page-section pinned-section" aria-label="مقالات مثبتة">
          <Container>
            <SectionHeading
              title="مقالات مثبتة"
              description="مختارات مثبتة من فريق التحرير"
            />
            <div className="pinned-grid">
              {pinnedArticles.map((article, index) => (
                <div
                  key={article.slug}
                  className={`pinned-grid__item pinned-grid__item--${index === 0 ? 'lead' : 'card'}`}
                >
                  <span className="pinned-grid__badge">
                    <span aria-hidden="true">📌</span> مثبت
                  </span>
                  <ArticleCard
                    article={article}
                    variant={index === 0 ? 'standard-wide' : 'default'}
                  />
                </div>
              ))}
            </div>
          </Container>
        </section>
      )}

      <section className="home-poll-section" aria-label="استطلاع الرأي">
        <Container>
          <div className="home-poll-section__rail">
            <PollWidget language={lang} />
          </div>
        </Container>
      </section>

      {shownPicks.length > 0 && (
        <section className="page-section page-section--alt">
          <Container>
            <SectionHeading title="مختارات التحرير" description="قصص مختارة بعناية من فريق التحرير" />
            {shownPicks.length > 1 ? (
              <div className="featured-grid">
                <ArticleCard article={shownPicks[0]} variant="standard-wide" />
                <div className="featured-grid__stack">
                  {shownPicks.slice(1, 3).map((article) => (
                    <ArticleCard key={article.slug} article={article} />
                  ))}
                </div>
              </div>
            ) : (
              <ArticleCard article={shownPicks[0]} variant="standard-wide" />
            )}
          </Container>
        </section>
      )}

      <section className="page-section">
        <Container>
          <SectionHeading
            title="آخر الأخبار"
            description="مزيج من أحدث المقالات وموضوعات تستحق القراءة"
            action={totalPages > 1 ? <Link to="/news" className="section-heading__action">عرض كل الأخبار</Link> : undefined}
          />
          {mixed.length > 0 ? (
            <div className="editorial-mix">
              {mixed.map((article, index) => {
                const variant = index === 0 ? 'standard-wide' : index % 4 === 3 ? 'horizontal' : 'default'
                const spanClass = index === 0 ? 'editorial-mix__item editorial-mix__item--lead' : 'editorial-mix__item'
                return (
                  <div key={article.slug} className={spanClass}>
                    <ArticleCard
                      article={article}
                      variant={variant}
                      imageShape={variant === 'horizontal' ? 'circle' : 'wide'}
                    />
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="empty-state">لا توجد مقالات منشورة بعد.</p>
          )}
          {totalPages > 1 && (
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </Container>
      </section>

      <section className="page-section page-section--alt">
        <Container>
          <SectionHeading title="التصنيفات" description="تصفح المحتوى حسب الموضوع الذي يهمك" />
          {categories.length > 0 ? (
            <div className="categories-grid">
              {categories.map((category) => (
                <Link key={category.slug} to={`/category/${category.slug}`} className="category-card">
                  <div className="category-card__top">
                    <span className="category-card__icon" aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>
                    </span>
                  </div>
                  <h3 className="category-card__name">{category.name}</h3>
                  <p className="category-card__description">{category.description || 'اكتشف أحدث المقالات في هذا القسم.'}</p>
                  <span className="category-card__arrow" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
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
          <div className="newsletter__card">
            <div className="newsletter__text">
              <span className="section-eyebrow">كن على اطلاع</span>
              <h2 className="newsletter__title">اشترك في نشرة TECH VISION</h2>
              <p className="newsletter__description">
                يصلك الجديد من أخبار التكنولوجيا والتحليل مباشرة إلى بريدك الإلكتروني.
              </p>
            </div>
            <div className="newsletter__form-wrap">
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
                  {newsletterBusy ? 'جارٍ الاشتراك...' : 'اشترك الآن'}
                </Button>
              </form>
              {newsletterMessage && (
                <p className={`newsletter__message newsletter__message--${newsletterMessage.type}`} role={newsletterMessage.type === 'error' ? 'alert' : 'status'}>
                  {newsletterMessage.text}
                </p>
              )}
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}


