import { useEffect, useState } from 'react'
import { ArticleCard } from '../components/ArticleCard'
import { SectionHeading } from '../components/SectionHeading'
import { Container } from '../components/Container'
import { Button } from '../components/Button'
import type { Article, Category } from '../types'
import {
  getPublishedArticles,
  getPublishedCategories,
  isValidEmail,
  subscribeNewsletter,
} from '../lib/supabase/queries'
import { mapPublicArticle, mapPublicCategory } from '../lib/supabase/mappers'
import { usePageMeta } from '../lib/usePageMeta'

export function HomePage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [ready, setReady] = useState(false)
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
    setNewsletterBusy(true)
    setNewsletterMessage(null)
    try {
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
    let active = true
    async function load() {
      try {
        const [articleRows, categoryRows] = await Promise.all([
          getPublishedArticles('ar'),
          getPublishedCategories('ar'),
        ])
        if (!active) return
        setArticles(articleRows.map(mapPublicArticle))
        setCategories(categoryRows.map(mapPublicCategory))
      } catch {
        if (!active) return
        setArticles([])
        setCategories([])
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  usePageMeta({
    title: 'الرئيسية',
    description: 'أحدث أخبار التكنولوجيا والرقمية في الجزائر والعالم العربي',
    canonicalPath: '/',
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

  const hero = articles.find((a) => a.hero) ?? articles[0]
  const featured = articles.filter((a) => a.featured)
  const trending = articles.filter((a) => a.trending)

  if (!hero) {
    return (
      <section className="page-section">
        <Container>
          <p className="empty-state">لا توجد مقالات منشورة بعد.</p>
        </Container>
      </section>
    )
  }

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
          {trending.length > 0 ? (
            <div className="trending-list">
              {trending.map((article) => (
                <ArticleCard
                  key={article.slug}
                  article={article}
                  variant="horizontal"
                />
              ))}
            </div>
          ) : (
            <p className="empty-state">لا توجد مقالات ضمن الأكثر رواجاً حالياً.</p>
          )}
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
