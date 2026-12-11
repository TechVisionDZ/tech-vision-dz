import { useSearchParams } from 'react-router-dom'
import { Container } from '../components/Container'
import {
  sourceCategories,
  technologySources,
  type TechnologySource,
} from '../data/technologySources'
import { usePageMeta } from '../lib/usePageMeta'
import { resolveLegalLanguage, type LegalLanguage } from '../lib/legal'
import { translateSourceDescription } from '../data/technologySourceDescriptions'

interface SourcesCopy {
  title: string
  description: string
  intro: string
  opensInNew: string
  categoryMeta: Record<
    string,
    { title: string; description: string }
  >
}

const COPY: Record<LegalLanguage, SourcesCopy> = {
  ar: {
    title: 'مصادرنا التقنية',
    description:
      'تعرّف على أبرز المواقع والمنصات المتخصصة في أخبار التكنولوجيا والهواتف الذكية والذكاء الاصطناعي ومكونات الحاسوب التي نتابعها في Tech Vision DZ.',
    intro:
      'نعتمد في متابعة أخبار التكنولوجيا على مجموعة من المواقع والمنصات المتخصصة، التي تتيح لنا الاطلاع على أحدث المستجدات والتقارير المتعلقة بعالم التقنية. نستفيد من هذه المصادر في متابعة مجالات مختلفة، ولا يعني إدراجها اعتماد كل مقال على جميعها أو وجود شراكة أو ارتباط رسمي معها.',
    opensInNew: 'يفتح الموقع في نافذة جديدة',
    categoryMeta: {},
  },
  en: {
    title: 'Technical Resources',
    description:
      'The websites and platforms TECH VISION DZ follows for technology, smartphone, artificial intelligence and computer hardware news.',
    intro:
      'We follow technology news through a set of specialist websites and platforms. They keep us informed of the latest developments and reports, and we use them across different areas of coverage. Their inclusion does not mean that every article relies on all of them, or that a partnership or official affiliation exists.',
    opensInNew: 'Opens in a new window',
    categoryMeta: {
      'smartphones-android': {
        title: 'Smartphones and Android',
        description: 'Phone news, reviews and Android updates.',
      },
      'technology-news': {
        title: 'Technology news and digital innovation',
        description: 'Coverage of technology, companies and digital innovation.',
      },
      'international-news': {
        title: 'International news and coverage',
        description: 'Global developments that intersect with the technology sector.',
      },
      'computer-hardware': {
        title: 'Computer hardware and graphics',
        description: 'Hardware, graphics processors and computer components news.',
      },
    },
  },
  fr: {
    title: 'Ressources techniques',
    description:
      'Les sites et plateformes suivis par TECH VISION DZ pour l’actualité technologique, les smartphones, l’intelligence artificielle et le matériel informatique.',
    intro:
      'Nous suivons l’actualité technologique à travers plusieurs sites et plateformes spécialisés. Ils nous permettent de connaître les derniers développements et rapports, dans différents domaines. Leur présence ne signifie pas que chaque article s’appuie sur tous, ni qu’un partenariat ou une affiliation officielle existe.',
    opensInNew: 'S’ouvre dans une nouvelle fenêtre',
    categoryMeta: {
      'smartphones-android': {
        title: 'Smartphones et Android',
        description: 'Actualités des téléphones, tests et mises à jour Android.',
      },
      'technology-news': {
        title: 'Actualité technologique et innovation numérique',
        description: 'Couverture de la technologie, des entreprises et de l’innovation.',
      },
      'international-news': {
        title: 'Actualité et couverture internationales',
        description: 'Développements mondiaux liés au secteur technologique.',
      },
      'computer-hardware': {
        title: 'Matériel informatique et graphique',
        description: 'Actualités du matériel, des processeurs graphiques et des composants.',
      },
    },
  },
  ru: {
    title: 'Технические источники',
    description:
      'Сайты и платформы, которые TECH VISION DZ использует для новостей о технологиях, смартфонах, искусственном интеллекте и компьютерном железе.',
    intro:
      'Мы следим за технологическими новостями через специализированные сайты и платформы. Они помогают узнавать о последних событиях и отчётах в разных областях. Их включение не означает, что каждая статья опирается на все источники, или что существует партнёрство либо официальная связь.',
    opensInNew: 'Открывается в новом окне',
    categoryMeta: {
      'smartphones-android': {
        title: 'Смартфоны и Android',
        description: 'Новости телефонов, обзоры и обновления Android.',
      },
      'technology-news': {
        title: 'Технологические новости и цифровые инновации',
        description: 'Освещение технологий, компаний и цифровых инноваций.',
      },
      'international-news': {
        title: 'Международные новости',
        description: 'Мировые события, связанные с технологическим сектором.',
      },
      'computer-hardware': {
        title: 'Компьютерное железо и графика',
        description: 'Новости железа, графических процессоров и комплектующих.',
      },
    },
  },
}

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

function SourceCard({
  source,
  language,
  opensInNew,
}: {
  source: TechnologySource
  language: LegalLanguage
  opensInNew: string
}) {
  const description =
    language === 'ar'
      ? source.description
      : translateSourceDescription(source.name, language, source.description)

  return (
    <li className="sources-card">
      <a
        className="sources-card__link"
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${source.name}, ${opensInNew}`}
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
          <span className="sources-card__description" dir="auto">
            {description}
          </span>
          <span className="sources-card__external">
            {opensInNew} <span aria-hidden="true">↗</span>
          </span>
        </span>
      </a>
    </li>
  )
}

export function SourcesPage() {
  const [searchParams] = useSearchParams()
  const language = resolveLegalLanguage(searchParams.get('lang'))
  const copy = COPY[language]
  const isRtl = language === 'ar'

  usePageMeta({
    title: copy.title,
    description: copy.description,
    canonicalPath: language === 'ar' ? '/sources' : `/sources?lang=${language}`,
    languageCode: language,
    alternates: [
      { languageCode: 'ar', href: '/sources' },
      { languageCode: 'en', href: '/sources?lang=en' },
      { languageCode: 'fr', href: '/sources?lang=fr' },
      { languageCode: 'ru', href: '/sources?lang=ru' },
    ],
  })

  return (
    <div className="page-section">
      <Container>
        <article
          className="static-page sources-page"
          lang={language}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <nav className="language-switcher sources-page__lang" aria-label={copy.title}>
            {(
              [
                { code: 'ar', label: 'العربية' },
                { code: 'en', label: 'English' },
                { code: 'fr', label: 'Français' },
                { code: 'ru', label: 'Русский' },
              ] as const
            ).map((option) =>
              option.code === language ? (
                <span
                  key={option.code}
                  className="language-switcher__item is-current"
                  aria-current="page"
                >
                  {option.label}
                </span>
              ) : (
                <a
                  key={option.code}
                  className="language-switcher__item"
                  href={option.code === 'ar' ? '/sources' : `/sources?lang=${option.code}`}
                  lang={option.code}
                >
                  {option.label}
                </a>
              ),
            )}
          </nav>

          <h1>{copy.title}</h1>
          <div className="static-page__body">
            <p className="sources-page__intro">{copy.intro}</p>

            <div className="sources-categories">
              {sourceCategories.map((category) => {
                const categorySources = technologySources.filter(
                  (source) => source.categoryId === category.id,
                )
                const meta = copy.categoryMeta[category.id]
                const heading = meta?.title ?? category.title
                const description = meta?.description ?? category.description

                return (
                  <section
                    className="sources-category"
                    key={category.id}
                    aria-labelledby={`sources-${category.id}`}
                  >
                    <div className="sources-category__heading">
                      <div>
                        <h2 id={`sources-${category.id}`}>{heading}</h2>
                        <p dir={isRtl ? 'rtl' : undefined}>{description}</p>
                      </div>
                      <span className="sources-category__count">
                        {categorySources.length}
                      </span>
                    </div>
                    <ul className="sources-grid">
                      {categorySources.map((source) => (
                        <SourceCard
                          key={source.name}
                          source={source}
                          language={language}
                          opensInNew={copy.opensInNew}
                        />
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
