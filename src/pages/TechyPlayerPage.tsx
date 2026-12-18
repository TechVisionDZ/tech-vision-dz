import { useState, useRef, useEffect } from 'react'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import {
  techyPlayerCopy,
  type TechyPlayerLanguage,
  TECHY_PLAYER_LANGUAGES,
  TECHY_PLAYER_PALETTE,
} from '../lib/techy-player-content'
import { TECHY_PLAYER_HOME_PATH, TECHY_PLAYER_PRIVACY_PATH, TECHY_PLAYER_TERMS_PATH } from '../lib/techy-player-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const APP_ICON = '/images/techy-player-icon-512.svg'
const GITHUB_REPO_URL = 'https://github.com/TechVisionDZ/techy-player'
const CONTACT_EMAIL = 'techyplayer@techvisiondz.com'

// App info from the Android project
const APP_INFO = {
  name: 'Techy Player',
  version: '1.2.1',
  versionCode: 9,
  minAndroid: 'Android 6.0 (API 23)',
  packageName: 'com.techvisiondz.techyplayer',
  category: 'Music & Audio / Video Players',
  provider: 'TECH VISION DZ',
  fileFormat: 'APK',
  apkSize: '8.5 MB',
  apkSizeBytes: 8500000,
}

function fillTemplate(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  )
}

export function TechyPlayerPage() {
  const [language, setLanguage] = useState<TechyPlayerLanguage>('en')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<TechyPlayerLanguage>(language)
  const copy = techyPlayerCopy[language]
  const isRtl = language === 'ar'

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  usePageMeta({
    title: copy.metaTitle,
    description: copy.metaDescription,
    canonicalPath: TECHY_PLAYER_HOME_PATH,
    ogImage: APP_ICON,
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      softwareApplicationSchema({
        name: APP_INFO.name,
        url: canonicalUrl(TECHY_PLAYER_HOME_PATH),
        softwareVersion: APP_INFO.version,
        operatingSystem: APP_INFO.minAndroid,
        applicationCategory: 'MusicAndAudioApplication',
        fileSize: `${(APP_INFO.apkSizeBytes / 1000000).toFixed(2)}MB`,
      }),
      breadcrumbSchema([
        { name: isRtl ? 'الرئيسية' : 'Home', path: '/' },
        { name: APP_INFO.name, path: TECHY_PLAYER_HOME_PATH },
      ]),
    ],
  })

  const values = { version: APP_INFO.version }

  return (
    <div className="page-section app-page techy-player-page">
      <Container>
        <div className="techy-player-topbar">
          <span className="techy-player-topbar__brand">{APP_INFO.name}</span>
          <div className="techy-player-lang-switcher">
            <span className="techy-player-lang-switcher__label">{copy.langSwitchLabel}</span>
            {TECHY_PLAYER_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`techy-player-lang-switcher__button${
                  language === lang.code ? ' techy-player-lang-switcher__button--active' : ''
                }`}
                onClick={() => setLanguage(lang.code)}
                aria-label={lang.label}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <article lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="techy-player-body">
          <section className="techy-player-hero" aria-labelledby="techy-player-hero-title">
            <div className="techy-player-hero__stage" aria-hidden="true">
              <span className="techy-player-hero__glow" />
              <img
                className="techy-player-hero__icon"
                src={APP_ICON}
                width={512}
                height={512}
                alt={`${APP_INFO.name} app icon`}
              />
            </div>

            <div className="techy-player-hero__text">
              <span className="techy-player-hero__badge">
                {fillTemplate(copy.heroBadge, values)}
              </span>
              <h1 className="techy-player-hero__title" id="techy-player-hero-title" ref={headingRef} tabIndex={-1}>
                {copy.heroTitle}
              </h1>
              <p className="techy-player-hero__subtitle">{copy.heroSubtitle}</p>

              <div className="techy-player-hero__actions">
                <ButtonLink
                  variant="primary"
                  size="lg"
                  to={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {fillTemplate(copy.downloadCta, values)}
                </ButtonLink>
                <ButtonLink
                  variant="secondary"
                  size="lg"
                  to={`${GITHUB_REPO_URL}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.releaseCta}
                </ButtonLink>
              </div>

              <p className="techy-player-hero__meta" dir="ltr">
                v{APP_INFO.version} ({APP_INFO.versionCode}) • APK • {APP_INFO.minAndroid} • {APP_INFO.apkSize}
              </p>

              <ul className="techy-player-hero__facts">
                {copy.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="techy-player-section" aria-labelledby="techy-player-identity-title">
            <h2 className="techy-player-section__title" id="techy-player-identity-title">
              {copy.identityTitle}
            </h2>
            <p className="techy-player-section__note">{copy.identityNote}</p>
            <div className="techy-player-identity">
              <div className="techy-player-identity__points">
                {copy.identityPoints.map((point) => (
                  <div className="techy-player-identity__point" key={point.title}>
                    <h3>{point.title}</h3>
                    <p>{point.body}</p>
                  </div>
                ))}
              </div>
              <div className="techy-player-palette">
                <span className="techy-player-palette__label">{copy.paletteLabel}</span>
                <ul className="techy-player-palette__list">
                  {TECHY_PLAYER_PALETTE.map((color, index) => (
                    <li className="techy-player-palette__chip" key={color}>
                      <span
                        className="techy-player-palette__swatch"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <span>{copy.paletteColors[index]}</span>
                      <code dir="ltr">{color}</code>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="techy-player-section" aria-labelledby="techy-player-features-title">
            <h2 className="techy-player-section__title" id="techy-player-features-title">
              {copy.featuresTitle}
            </h2>
            <ul className="techy-player-feature-grid">
              {copy.features.map((feature) => (
                <li className="techy-player-feature" key={feature.title}>
                  <span className="techy-player-feature__icon" aria-hidden="true">
                    ✓
                  </span>
                  <div>
                    <h3 className="techy-player-feature__title">{feature.title}</h3>
                    <p className="techy-player-feature__body">{feature.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="techy-player-section" aria-labelledby="techy-player-info-title">
            <h2 className="techy-player-section__title" id="techy-player-info-title">
              {copy.infoTitle}
            </h2>
            <dl className="techy-player-specs">
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.appName}</dt>
                <dd>{APP_INFO.name}</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.platform}</dt>
                <dd>Android</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.version}</dt>
                <dd dir="ltr">{APP_INFO.version}</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.versionCode}</dt>
                <dd dir="ltr">{APP_INFO.versionCode}</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.minAndroid}</dt>
                <dd dir="ltr">{APP_INFO.minAndroid}</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.category}</dt>
                <dd>{copy.categoryValue}</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.provider}</dt>
                <dd>{APP_INFO.provider}</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.packageName}</dt>
                <dd dir="ltr">
                  <code>{APP_INFO.packageName}</code>
                </dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.fileFormat}</dt>
                <dd dir="ltr">{APP_INFO.fileFormat}</dd>
              </div>
              <div className="techy-player-specs__row">
                <dt>{copy.specLabels.apkSize}</dt>
                <dd dir="ltr">{APP_INFO.apkSizeBytes.toLocaleString('en-US')} ({APP_INFO.apkSize})</dd>
              </div>
            </dl>
          </section>

          <section className="techy-player-section" aria-labelledby="techy-player-download-title">
            <h2 className="techy-player-section__title" id="techy-player-download-title">
              {copy.downloadTitle}
            </h2>
            <div className="techy-player-download">
              <p className="techy-player-download__lead">{copy.downloadLead}</p>
              <dl className="techy-player-download__spec">
                <div>
                  <dt>{copy.downloadSpecLabels.version}</dt>
                  <dd dir="ltr">{APP_INFO.version}</dd>
                </div>
                <div>
                  <dt>{copy.downloadSpecLabels.versionCode}</dt>
                  <dd dir="ltr">{APP_INFO.versionCode}</dd>
                </div>
                <div>
                  <dt>{copy.downloadSpecLabels.minAndroid}</dt>
                  <dd>{APP_INFO.minAndroid}</dd>
                </div>
              </dl>
              <div className="techy-player-download__actions">
                <ButtonLink
                  variant="primary"
                  size="lg"
                  to={`${GITHUB_REPO_URL}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.downloadPrimary}
                </ButtonLink>
                <ButtonLink
                  variant="secondary"
                  size="lg"
                  to={`${GITHUB_REPO_URL}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.downloadRelease}
                </ButtonLink>
              </div>
              <p className="techy-player-download__note">{copy.downloadNote}</p>
            </div>

            <div className="techy-player-sha">
              <h3 className="techy-player-sha__title">{copy.shaTitle}</h3>
              <p className="techy-player-sha__text">{copy.shaText}</p>
              <code className="techy-player-sha__value" dir="ltr">
                SHA256 checksum available on GitHub release page
              </code>
            </div>
          </section>

          <section className="techy-player-section" aria-labelledby="techy-player-security-title">
            <h2 className="techy-player-section__title" id="techy-player-security-title">
              {copy.securityTitle}
            </h2>
            <div className="techy-player-card">
              <p className="techy-player-card__lead">{copy.securityLead}</p>
              <ul className="techy-player-checklist">
                {copy.securityPoints.map((point) => (
                  <li key={point}>
                    <span className="techy-player-checklist__mark" aria-hidden="true">
                      ✓
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <p className="techy-player-card__note">{copy.securityNote}</p>
            </div>
          </section>

          <section className="techy-player-section" aria-labelledby="techy-player-install-title">
            <h2 className="techy-player-section__title" id="techy-player-install-title">
              {copy.installTitle}
            </h2>
            <ol className="techy-player-steps">
              {copy.installSteps.map((step) => (
                <li key={step} className="techy-player-steps__item">
                  {step}
                </li>
              ))}
            </ol>
          </section>

          <section className="techy-player-section" aria-labelledby="techy-player-links-title">
            <h2 className="techy-player-section__title" id="techy-player-links-title">
              {copy.linksTitle}
            </h2>
            <ul className="techy-player-links">
              {copy.links.map((link) => (
                <li className="techy-player-links__item" key={link.label}>
                  <a
                    className="techy-player-links__link"
                    href={link.href}
                    {...(link.href.startsWith('http')
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                  >
                    {link.label}
                  </a>
                  <p className="techy-player-links__note">{link.note}</p>
                </li>
              ))}
            </ul>
          </section>

          <p className="techy-player-privacy-link">
            {copy.privacyLead}{' '}
            <a href={TECHY_PLAYER_PRIVACY_PATH}>{copy.privacyLink}</a>.
          </p>
        </article>
      </Container>
    </div>
  )
}
