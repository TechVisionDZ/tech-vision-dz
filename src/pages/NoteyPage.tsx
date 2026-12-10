import { useEffect, useRef, useState } from 'react'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { NoteyLanguageSwitcher } from '../components/NoteyLanguageSwitcher'
import {
  noteyCopy,
  type NoteyLanguage,
} from '../lib/notey-content'
import { noteyRelease } from '../lib/notey-release'
import { NOTEY_HOME_PATH, NOTEY_PRIVACY_PATH } from '../lib/notey-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const APP_ICON = '/images/notey-app-icon-512.png'
const APP_LOGO = '/images/notey-logo.svg'
const GITHUB_REPO_URL = 'https://github.com/TechVisionDZ/notey'
const GITHUB_RELEASES_URL = 'https://github.com/TechVisionDZ/notey/releases'

const RELEASE_DATE = noteyRelease.publishedAt.slice(0, 10)

function fillVersion(template: string): string {
  return template
    .replaceAll('{version}', noteyRelease.version)
    .replaceAll('{versionCode}', String(noteyRelease.versionCode))
}

export function NoteyPage() {
  const [language, setLanguage] = useState<NoteyLanguage>('ar')
  const [shaStatus, setShaStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<NoteyLanguage>(language)
  const copy = noteyCopy[language]
  const isRtl = language === 'ar'

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  async function copySha() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable')
      }
      await navigator.clipboard.writeText(noteyRelease.sha256)
      setShaStatus('copied')
    } catch {
      setShaStatus('error')
    }
  }

  function handleDownload() {
    window.location.assign(noteyRelease.releaseAssetUrl)
  }

  usePageMeta({
    title: copy.metaTitle,
    description: copy.metaDescription,
    canonicalPath: NOTEY_HOME_PATH,
    ogImage: APP_ICON,
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      softwareApplicationSchema({
        name: noteyRelease.name,
        url: canonicalUrl(NOTEY_HOME_PATH),
        downloadUrl: noteyRelease.downloadUrl,
        softwareVersion: noteyRelease.version,
        operatingSystem: `${noteyRelease.minAndroid} (API ${noteyRelease.minSdk})`,
        applicationCategory: 'ProductivityApplication',
        fileSize: `${(noteyRelease.apkSizeBytes / 1000000).toFixed(2)}MB`,
      }),
      breadcrumbSchema([
        { name: 'الرئيسية', path: '/' },
        { name: noteyRelease.name, path: NOTEY_HOME_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-page notey-page">
      <Container>
        <div className="notey-topbar">
          <span className="notey-topbar__brand">{noteyRelease.name}</span>
          <NoteyLanguageSwitcher
            language={language}
            onChange={setLanguage}
            label={copy.langSwitchLabel}
          />
        </div>

        <article lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="notey-body">
          <section className="notey-hero" aria-labelledby="notey-hero-title">
            <div className="notey-hero__stage" aria-hidden="true">
              <span className="notey-hero__glow" />
              <img className="notey-hero__mark" src={APP_LOGO} alt="" width={200} height={200} />
              <span className="notey-hero__swatch notey-hero__swatch--gold" />
              <span className="notey-hero__swatch notey-hero__swatch--coral" />
            </div>

            <div className="notey-hero__text">
              <img
                className="notey-hero__icon"
                src={APP_ICON}
                width={512}
                height={512}
                alt="Notey"
              />
              <span className="notey-hero__badge">
                {fillVersion(copy.heroBadge)}
              </span>
              <h1 className="notey-hero__title" id="notey-hero-title" ref={headingRef} tabIndex={-1}>
                {copy.heroTitle}
              </h1>
              <p className="notey-hero__subtitle">{copy.heroSubtitle}</p>

              <div className="notey-hero__actions">
                <button
                  type="button"
                  className="button button--primary button--lg"
                  onClick={handleDownload}
                >
                  {fillVersion(copy.downloadCta)}
                </button>
                <ButtonLink variant="secondary" size="lg" to={NOTEY_PRIVACY_PATH}>
                  {copy.privacyCta}
                </ButtonLink>
              </div>

              <p className="notey-hero__meta" dir="ltr">
                v{noteyRelease.version} ({noteyRelease.versionCode}) • APK •{' '}
                {noteyRelease.minAndroid} • {noteyRelease.apkSizeLabel}
              </p>

              <ul className="notey-hero__facts">
                {copy.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="notey-section" aria-labelledby="notey-overview-title">
            <h2 className="notey-section__title" id="notey-overview-title">
              {copy.overview.title}
            </h2>
            <p className="notey-section__lead">{copy.overview.lead}</p>
            <div className="notey-overview">
              <div className="notey-overview__points">
                {copy.overview.points.map((point) => (
                  <div className="notey-overview__point" key={point.title}>
                    <h3>{point.title}</h3>
                    <p>{point.body}</p>
                  </div>
                ))}
              </div>
              <dl className="notey-stats">
                {copy.overview.stats.map((stat) => (
                  <div className="notey-stats__item" key={stat.name}>
                    <dd>{stat.value}</dd>
                    <dt>{stat.name}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="notey-section" aria-labelledby="notey-new-title">
            <h2 className="notey-section__title" id="notey-new-title">
              {copy.whatsNew.title}
            </h2>
            <p className="notey-section__lead">{copy.whatsNew.lead}</p>
            <ul className="notey-checklist">
              {copy.whatsNew.items.map((item) => (
                <li key={item}>
                  <span className="notey-checklist__mark" aria-hidden="true">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="notey-section notey-section--showcase" aria-labelledby="notey-showcase-title">
            <h2 className="notey-section__title" id="notey-showcase-title">
              {copy.showcase.title}
            </h2>
            <p className="notey-section__lead">{copy.showcase.lead}</p>

            <div className="notey-showcase" aria-hidden="true">
              <div className="notey-showcase__panel notey-showcase__panel--light">
                <span className="notey-showcase__label">Light</span>
                <span className="notey-showcase__line notey-showcase__line--1" />
                <span className="notey-showcase__line notey-showcase__line--2" />
                <span className="notey-showcase__line notey-showcase__line--3" />
                <span className="notey-showcase__chip" />
              </div>
              <div className="notey-showcase__panel notey-showcase__panel--dark">
                <span className="notey-showcase__label">Dark</span>
                <span className="notey-showcase__line notey-showcase__line--1" />
                <span className="notey-showcase__line notey-showcase__line--2" />
                <span className="notey-showcase__line notey-showcase__line--3" />
                <span className="notey-showcase__chip" />
              </div>
            </div>

            <p className="notey-section__note">{copy.showcase.note}</p>

            <div className="notey-identity">
              {copy.showcase.cards.map((card) => (
                <div className="notey-identity__card" key={card.title}>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </div>
              ))}
            </div>

            <div className="notey-palette">
              <span className="notey-palette__label">{copy.showcase.paletteLabel}</span>
              <ul className="notey-palette__list">
                {copy.showcase.palette.map((color) => (
                  <li className="notey-palette__chip" key={color.value}>
                    <span
                      className="notey-palette__swatch"
                      style={{ backgroundColor: color.value }}
                      aria-hidden="true"
                    />
                    <span>{color.name}</span>
                    <code dir="ltr">{color.value}</code>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="notey-section" aria-labelledby="notey-features-title">
            <h2 className="notey-section__title" id="notey-features-title">
              {copy.features.title}
            </h2>
            <p className="notey-section__lead">{copy.features.lead}</p>
            <ul className="notey-grid">
              {copy.features.items.map((feature) => (
                <li className="notey-grid__item" key={feature.title}>
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="notey-section" aria-labelledby="notey-philosophy-title">
            <h2 className="notey-section__title" id="notey-philosophy-title">
              {copy.philosophy.title}
            </h2>
            <p className="notey-section__lead">{copy.philosophy.lead}</p>
            <div className="notey-principles">
              {copy.philosophy.items.map((item) => (
                <div className="notey-principle" key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="notey-section" aria-labelledby="notey-appearance-title">
            <h2 className="notey-section__title" id="notey-appearance-title">
              {copy.appearance.title}
            </h2>
            <p className="notey-section__lead">{copy.appearance.lead}</p>
            <div className="notey-themes">
              <div className="notey-theme notey-theme--light">
                <h3>{copy.appearance.light.title}</h3>
                <p>{copy.appearance.light.body}</p>
              </div>
              <div className="notey-theme notey-theme--dark">
                <h3>{copy.appearance.dark.title}</h3>
                <p>{copy.appearance.dark.body}</p>
              </div>
            </div>
            <p className="notey-section__note">{copy.appearance.note}</p>
          </section>

          <section className="notey-section" aria-labelledby="notey-specs-title">
            <h2 className="notey-section__title" id="notey-specs-title">
              {copy.specs.title}
            </h2>
            <dl className="notey-specs">
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.appName}</dt>
                <dd>{noteyRelease.name}</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.platform}</dt>
                <dd>Android</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.version}</dt>
                <dd dir="ltr">{noteyRelease.version}</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.versionCode}</dt>
                <dd dir="ltr">{noteyRelease.versionCode}</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.minAndroid}</dt>
                <dd dir="ltr">
                  {noteyRelease.minAndroid} (API {noteyRelease.minSdk})
                </dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.category}</dt>
                <dd>{copy.specs.categoryValue}</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.developer}</dt>
                <dd>TECH VISION DZ</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.packageName}</dt>
                <dd dir="ltr">
                  <code>{noteyRelease.packageName}</code>
                </dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.format}</dt>
                <dd dir="ltr">APK</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.apkName}</dt>
                <dd dir="ltr">{noteyRelease.apkAssetName}</dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.apkSize}</dt>
                <dd dir="ltr">
                  {noteyRelease.apkSizeBytes.toLocaleString('en-US')} ({noteyRelease.apkSizeLabel})
                </dd>
              </div>
              <div className="notey-specs__row">
                <dt>{copy.specs.labels.releaseDate}</dt>
                <dd dir="ltr">{RELEASE_DATE}</dd>
              </div>
            </dl>
          </section>

          <section className="notey-section" aria-labelledby="notey-download-title">
            <h2 className="notey-section__title" id="notey-download-title">
              {copy.download.title}
            </h2>
            <div className="notey-download">
              <p className="notey-download__lead">{copy.download.lead}</p>
              <dl className="notey-download__spec">
                <div>
                  <dt>{copy.download.versionLabel}</dt>
                  <dd dir="ltr">{noteyRelease.version}</dd>
                </div>
                <div>
                  <dt>{copy.download.versionCodeLabel}</dt>
                  <dd dir="ltr">{noteyRelease.versionCode}</dd>
                </div>
                <div>
                  <dt>{copy.download.sizeLabel}</dt>
                  <dd dir="ltr">{noteyRelease.apkSizeLabel}</dd>
                </div>
              </dl>
              <div className="notey-download__actions">
                <button
                  type="button"
                  className="button button--primary button--lg"
                  onClick={handleDownload}
                >
                  {fillVersion(copy.download.primaryLabel)}
                </button>
                <ButtonLink
                  variant="secondary"
                  size="lg"
                  to={noteyRelease.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.download.releaseLabel}
                </ButtonLink>
              </div>
              <p className="notey-download__note">{copy.download.note}</p>
            </div>

            <div className="notey-sha">
              <h3 className="notey-sha__title">{copy.download.shaTitle}</h3>
              <p className="notey-sha__text">{copy.download.shaText}</p>
              <code className="notey-sha__value" dir="ltr">
                {noteyRelease.sha256}
              </code>
              <div className="notey-sha__actions">
                <button
                  type="button"
                  className="button button--secondary button--sm"
                  onClick={() => {
                    void copySha()
                  }}
                >
                  {shaStatus === 'copied'
                    ? copy.download.copiedLabel
                    : copy.download.copyLabel}
                </button>
                <span className="notey-sha__status" role="status" aria-live="polite">
                  {shaStatus === 'copied'
                    ? copy.download.copiedLabel
                    : shaStatus === 'error'
                      ? copy.download.copyError
                      : ''}
                </span>
              </div>
            </div>
          </section>

          <section className="notey-section" aria-labelledby="notey-security-title">
            <h2 className="notey-section__title" id="notey-security-title">
              {copy.security.title}
            </h2>
            <div className="notey-card">
              <p className="notey-card__lead">{copy.security.lead}</p>
              <ul className="notey-checklist">
                {copy.security.items.map((item) => (
                  <li key={item}>
                    <span className="notey-checklist__mark" aria-hidden="true">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="notey-card__note">{copy.security.note}</p>
            </div>
          </section>

          <section className="notey-section" aria-labelledby="notey-install-title">
            <h2 className="notey-section__title" id="notey-install-title">
              {copy.install.title}
            </h2>
            <ol className="notey-steps">
              {copy.install.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          <section className="notey-section" aria-labelledby="notey-privacy-title">
            <h2 className="notey-section__title" id="notey-privacy-title">
              {copy.privacySummary.title}
            </h2>
            <p className="notey-section__lead">{copy.privacySummary.lead}</p>
            <ul className="notey-checklist">
              {copy.privacySummary.items.map((item) => (
                <li key={item}>
                  <span className="notey-checklist__mark" aria-hidden="true">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p>
              <ButtonLink variant="secondary" to={NOTEY_PRIVACY_PATH}>
                {copy.privacySummary.linkLabel}
              </ButtonLink>
            </p>
          </section>

          <section className="notey-section" aria-labelledby="notey-links-title">
            <h2 className="notey-section__title" id="notey-links-title">
              {copy.links.title}
            </h2>
            <ul className="notey-links">
              <li className="notey-links__item">
                <a className="notey-links__link" href={NOTEY_PRIVACY_PATH}>
                  {copy.links.items[0].label}
                </a>
                <p>{copy.links.items[0].note}</p>
              </li>
              <li className="notey-links__item">
                <a
                  className="notey-links__link"
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.links.items[1].label}
                </a>
                <p>{copy.links.items[1].note}</p>
              </li>
              <li className="notey-links__item">
                <a
                  className="notey-links__link"
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.links.items[2].label}
                </a>
                <p>{copy.links.items[2].note}</p>
              </li>
              <li className="notey-links__item">
                <a className="notey-links__link" href="/app">
                  {copy.links.items[3].label}
                </a>
                <p>{copy.links.items[3].note}</p>
              </li>
            </ul>
          </section>

          <p className="notey-footer">
            {copy.privacyFooter}{' '}
            <a href={NOTEY_PRIVACY_PATH}>{copy.privacyCta}</a>.
          </p>
        </article>
      </Container>
    </div>
  )
}
