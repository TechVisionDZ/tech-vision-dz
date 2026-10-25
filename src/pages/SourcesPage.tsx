import { Container } from '../components/Container'
import {
  sourceCategories,
  technologySources,
  type TechnologySource,
} from '../data/technologySources'
import { usePageMeta } from '../lib/usePageMeta'

const description =
  'تعرّف على أبرز المواقع والمنصات المتخصصة في أخبار التكنولوجيا والهواتف الذكية والذكاء الاصطناعي ومكونات الحاسوب التي نتابعها في Tech Vision DZ.'

function FallbackSourceIcon() {
  return (
    <svg
      className="sources-card__fallback"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3.5 12h17M12 3c2.2 2.4 3.3 5.4 3.3 9s-1.1 6.6-3.3 9c-2.2-2.4-3.3-5.4-3.3-9S9.8 5.4 12 3Z" />
    </svg>
  )
}

function SourceCard({ source }: { source: TechnologySource }) {
  return (
    <li className="sources-card">
      <a
        className="sources-card__link"
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${source.name}، يفتح الموقع في نافذة جديدة`}
      >
        <span
          className={`sources-card__icon${source.logoBackground ? ` sources-card__icon--${source.logoBackground}` : ''}`}
          aria-hidden="true"
        >
          <FallbackSourceIcon />
          {source.logoPath && (
            <img
              src={source.logoPath}
              alt=""
              loading="lazy"
              onError={(event) => {
                event.currentTarget.hidden = true
              }}
            />
          )}
        </span>
        <span className="sources-card__content">
          <span className="sources-card__name" dir="auto">
            {source.name}
          </span>
          <span className="sources-card__description">
            {source.description}
          </span>
          <span className="sources-card__external">
            يفتح في نافذة جديدة <span aria-hidden="true">↗</span>
          </span>
        </span>
      </a>
    </li>
  )
}

export function SourcesPage() {
  usePageMeta({
    title: 'مصادرنا التقنية',
    description,
    canonicalPath: '/sources',
  })

  return (
    <div className="page-section">
      <Container>
        <article className="static-page sources-page">
          <h1>مصادرنا التقنية</h1>
          <div className="static-page__body">
            <p className="sources-page__intro">
              نعتمد في متابعة أخبار التكنولوجيا على مجموعة من المواقع
              والمنصات المتخصصة، التي تتيح لنا الاطلاع على أحدث المستجدات
              والتقارير المتعلقة بعالم التقنية. نستفيد من هذه المصادر في متابعة
              مجالات مختلفة، ولا يعني إدراجها اعتماد كل مقال على جميعها أو وجود
              شراكة أو ارتباط رسمي معها.
            </p>

            <div className="sources-categories">
              {sourceCategories.map((category) => {
                const categorySources = technologySources.filter(
                  (source) => source.categoryId === category.id,
                )

                return (
                  <section
                    className="sources-category"
                    key={category.id}
                    aria-labelledby={`sources-${category.id}`}
                  >
                    <div className="sources-category__heading">
                      <div>
                        <h2 id={`sources-${category.id}`}>{category.title}</h2>
                        <p>{category.description}</p>
                      </div>
                      <span className="sources-category__count">
                        {categorySources.length}
                      </span>
                    </div>
                    <ul className="sources-grid">
                      {categorySources.map((source) => (
                        <SourceCard key={source.name} source={source} />
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          </div>
        </article>
      </Container>
    </div>
  )
}
