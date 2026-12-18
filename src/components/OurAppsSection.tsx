import { Link } from 'react-router-dom'
import { Container } from './Container'
import { FOOTER_APPS } from '../lib/footer-apps'
import { NOOR_HOME_PATH } from '../lib/noor-routes'
import { NOTEY_HOME_PATH } from '../lib/notey-routes'
import { TECHY_PLAYER_HOME_PATH } from '../lib/techy-player-routes'

interface HomeAppsCopy {
  eyebrow: string
  title: string
  description: string
  download: string
  learnMore: string
}

const COPY: Record<string, HomeAppsCopy> = {
  arq: {
    eyebrow: 'تطبيقاتنا',
    title: 'تطبيقاتنا',
    description: 'حمّل تطبيقات Tech Vision DZ على جهازك واكتشف أدوات مفيدة مصممة لتجربة سريعة وواضحة.',
    download: 'تحميل APK',
    learnMore: 'اكتشف المزيد',
  },
  ar: {
    eyebrow: 'تطبيقاتنا',
    title: 'تطبيقاتنا',
    description: 'حمّل تطبيقات Tech Vision DZ على جهازك واكتشف أدوات مفيدة بتجربة سريعة وواضحة.',
    download: 'تحميل APK',
    learnMore: 'اكتشف المزيد',
  },
  en: {
    eyebrow: 'Our apps',
    title: 'Our Apps',
    description: 'Download Tech Vision DZ apps and explore useful tools built for a fast, clear experience.',
    download: 'Download APK',
    learnMore: 'Learn more',
  },
  fr: {
    eyebrow: 'Nos applications',
    title: 'Nos applications',
    description: 'Téléchargez les applications Tech Vision DZ et découvrez des outils utiles, rapides et clairs.',
    download: 'Télécharger APK',
    learnMore: 'En savoir plus',
  },
  ru: {
    eyebrow: 'Наши приложения',
    title: 'Наши приложения',
    description: 'Скачайте приложения Tech Vision DZ и пользуйтесь удобными инструментами каждый день.',
    download: 'Скачать APK',
    learnMore: 'Подробнее',
  },
}

const APP_LINKS: Record<string, string> = {
  noor: NOOR_HOME_PATH,
  'tech-vision-dz': '/app',
  notey: NOTEY_HOME_PATH,
  'techy-player': TECHY_PLAYER_HOME_PATH,
}

export function OurAppsSection({ lang }: { lang: string }) {
  const copy = COPY[lang] ?? COPY.ar

  return (
    <section className="page-section page-section--alt our-apps" aria-labelledby="our-apps-title">
      <Container>
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">{copy.eyebrow}</span>
            <h2 id="our-apps-title" className="section-heading__title">{copy.title}</h2>
            <p className="section-heading__description">{copy.description}</p>
          </div>
        </div>
        <div className="our-apps__grid">
          {FOOTER_APPS.map((app) => {
            const pageHref = APP_LINKS[app.id] ?? '/app'
            return (
              <article key={app.id} className="our-apps__card">
                <Link className="our-apps__icon-link" to={pageHref} aria-label={app.name}>
                  <img
                    className="our-apps__icon"
                    src={app.icon}
                    alt=""
                    width={72}
                    height={72}
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
                <div className="our-apps__body">
                  <h3 className="our-apps__name">
                    <Link to={pageHref}>{app.name}</Link>
                  </h3>
                  <div className="our-apps__actions">
                    <a
                      className="button button--primary our-apps__btn"
                      href={app.downloadUrl}
                      download
                      rel="noopener noreferrer"
                    >
                      {copy.download}
                    </a>
                    <Link className="our-apps__more" to={pageHref}>
                      {copy.learnMore}
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
