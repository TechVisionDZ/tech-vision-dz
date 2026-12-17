import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { PageLanguageNav } from '../components/PageLanguageNav'
import { appRelease } from '../lib/app-release'
import { APP_LANDING, fillTemplate } from '../lib/app-landing-content'
import {
  LEGAL_LANGUAGES,
  legalAlternates,
  resolveLegalLanguage,
  type LegalLanguage,
} from '../lib/legal'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'
import { getVisitorCountryCode } from '../lib/country'
import { getAppDownloadSeed, getAppDownloadTotal, recordAppDownload, TECH_VISION_APP_KEY } from '../lib/supabase/queries/appDownloadStats'

// المتجر المعتمد في صفحة الهبوط يجب أن يشير إلى
// com.techvisiondz.app على APKPure.
const APKPURE_URL = 'https://apkpure.com/p/com.techvisiondz.app'

const AURORA_PALETTE = ['#4CB2FF', '#8BA0FF', '#35D6E8']

const BREADCRUMB_HOME: Record<LegalLanguage, string> = {
  ar: 'الرئيسية',
  en: 'Home',
  fr: 'Accueil',
  ru: 'Главная',
}

const ICON_ALT: Record<LegalLanguage, string> = {
  ar: 'أيقونة تطبيق TECH VISION DZ',
  en: 'TECH VISION DZ app icon',
  fr: 'Icône de l’application TECH VISION DZ',
  ru: 'Значок приложения TECH VISION DZ',
}

function CheckMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

export function AppPage() {
  const [searchParams] = useSearchParams()
  const language = resolveLegalLanguage(searchParams.get('lang'))
  const copy = APP_LANDING[language]
  const direction =
    LEGAL_LANGUAGES.find((option) => option.code === language)?.dir ?? 'rtl'
  const values = { version: appRelease.version }
  // The generated release label is Arabic; other languages state the size in MB.
  const apkSize =
    language === 'ar'
      ? appRelease.apkSizeLabel
      : `${(appRelease.apkSizeBytes / 1000000).toFixed(2)} MB`

  const [count, setCount] = useState<number>(getAppDownloadSeed(TECH_VISION_APP_KEY))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    void (async () => {
      const total = await getAppDownloadTotal(TECH_VISION_APP_KEY)
      if (active && typeof total === 'number') setCount(total)
    })()
    return () => { active = false }
  }, [])

  async function handleDownload() {
    if (busy) return
    setBusy(true)
    const country = await getVisitorCountryCode()
    const next = await recordAppDownload(TECH_VISION_APP_KEY, { sourcePath: '/app', countryCode: country })
    if (typeof next === 'number') setCount(next)
    else setCount((c) => c + 1)
    window.location.assign(appRelease.apkDownloadUrl)
  }

  usePageMeta({
    title: copy.metaTitle,
    description: fillTemplate(copy.metaDescription, values),
    canonicalPath: '/app',
    languageCode: language,
    alternates: legalAlternates('/app'),
    jsonLd: [
      softwareApplicationSchema({
        name: appRelease.name,
        url: canonicalUrl('/app'),
        softwareVersion: appRelease.version,
        operatingSystem: `${appRelease.minAndroid} (API ${appRelease.minSdk})`,
        fileSize: `${(appRelease.apkSizeBytes / 1000000).toFixed(2)}MB`,
      }),
      breadcrumbSchema([
        { name: BREADCRUMB_HOME[language], path: '/' },
        { name: appRelease.name, path: '/app' },
      ]),
    ],
  })

  return (
    <div className="page-section app-page" lang={language} dir={direction}>
      <Container>
        <PageLanguageNav path="/app" language={language} label={copy.languageLabel} />

        <section className="app-hero app-hero--aurora">
          <img
            className="app-hero__icon"
            src="/images/app-icon-tech-vision-dz.jpeg"
            width={512}
            height={512}
            alt={ICON_ALT[language]}
          />
          <span className="app-hero__badge">{copy.badge}</span>
          <h1 className="app-hero__title">{copy.title}</h1>
          <p className="app-hero__subtitle">{copy.subtitle}</p>
          <div className="app-hero__actions">
            <button type="button" className="button button--primary button--lg" onClick={() => void handleDownload()} disabled={busy}>
              {fillTemplate(copy.downloadCta, values)}
            </button>
            <ButtonLink
              variant="secondary"
              size="lg"
              to="/go/release/tech-vision-dz-android"
            >
              {copy.releaseCta}
            </ButtonLink>
          </div>
          <p className="app-hero__meta">
            <bdi dir="ltr">
              v{appRelease.version} ({appRelease.versionCode})
            </bdi>{' '}
            • APK • {appRelease.minAndroid} • <bdi>{apkSize}</bdi>
          </p>
          <p className="app-hero__download-count" aria-live="polite">
            <strong>{count.toLocaleString('en-US')}</strong> {copy.downloadsLabel}
          </p>
          <ul className="app-hero__facts">
            {copy.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="app-aurora-title">
          <h2 className="app-section__title" id="app-aurora-title">
            {copy.auroraTitle}
          </h2>
          <p className="app-section__note">{copy.auroraNote}</p>
          <div className="app-aurora">
            <div className="app-aurora__grid">
              {copy.auroraPoints.map((point) => (
                <div key={point.title} className="app-aurora__point">
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              ))}
            </div>
            <div className="app-aurora__palette">
              <span className="app-aurora__palette-label">{copy.paletteLabel}</span>
              <ul className="app-aurora__chips">
                {AURORA_PALETTE.map((value, index) => (
                  <li key={value} className="app-aurora__chip">
                    <span
                      className="app-aurora__swatch"
                      style={{ backgroundColor: value }}
                      aria-hidden="true"
                    />
                    {copy.paletteColors[index]}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="app-section app-section--wide" aria-labelledby="app-features-title">
          <h2 className="app-section__title" id="app-features-title">
            {copy.featuresTitle}
          </h2>
          <ul className="app-feature-grid">
            {copy.features.map((feature) => (
              <li key={feature.title} className="app-feature">
                <span className="app-feature__icon">
                  <CheckMark />
                </span>
                <div>
                  <h3 className="app-feature__title">{feature.title}</h3>
                  <p className="app-feature__body">{feature.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="app-info-title">
          <h2 className="app-section__title" id="app-info-title">
            {copy.infoTitle}
          </h2>
          <dl className="app-spec">
            <div className="app-spec__row">
              <dt>{copy.specLabels.appName}</dt>
              <dd>TECH VISION DZ</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.platform}</dt>
              <dd>Android</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.version}</dt>
              <dd dir="ltr">{appRelease.version}</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.versionCode}</dt>
              <dd dir="ltr">{appRelease.versionCode}</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.minAndroid}</dt>
              <dd dir="ltr">
                {appRelease.minAndroid} (API {appRelease.minSdk})
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.category}</dt>
              <dd>{copy.categoryValue}</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.provider}</dt>
              <dd>TECH VISION DZ</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.packageName}</dt>
              <dd dir="ltr">
                <code>{appRelease.packageName}</code>
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.fileFormat}</dt>
              <dd dir="ltr">APK</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.apkSize}</dt>
              <dd dir="ltr">
                {appRelease.apkSizeBytes.toLocaleString('en-US')} ({apkSize})
              </dd>
            </div>
          </dl>
        </section>

        <section className="app-section" aria-labelledby="app-download-title">
          <h2 className="app-section__title" id="app-download-title">
            {copy.downloadTitle}
          </h2>
          <div className="app-download">
            <p className="app-download__lead">{copy.downloadLead}</p>
            <dl className="app-download__spec">
              <div>
                <dt>{copy.downloadSpecLabels.version}</dt>
                <dd dir="ltr">{appRelease.version}</dd>
              </div>
              <div>
                <dt>{copy.downloadSpecLabels.versionCode}</dt>
                <dd dir="ltr">{appRelease.versionCode}</dd>
              </div>
              <div>
                <dt>{copy.downloadSpecLabels.minAndroid}</dt>
                <dd>{appRelease.minAndroid}</dd>
              </div>
            </dl>
            <div className="app-download__actions">
              <button type="button" className="button button--primary button--lg" onClick={() => void handleDownload()} disabled={busy}>
                {fillTemplate(copy.downloadPrimary, values)}
              </button>
              <ButtonLink
                variant="secondary"
                size="lg"
                to="/go/release/tech-vision-dz-android"
              >
                {copy.downloadRelease}
              </ButtonLink>
              <ButtonLink
                variant="secondary"
                size="lg"
                to={APKPURE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy.downloadApkPure}
              </ButtonLink>
            </div>
            <p className="app-download__note">
              {fillTemplate(copy.apkpureNote, values)}
            </p>
            <p className="app-download__note">{copy.downloadNote}</p>
          </div>

          <div className="app-sha">
            <h3 className="app-sha__title">{copy.shaTitle}</h3>
            <p className="app-sha__text">{copy.shaText}</p>
            <code className="app-sha__value" dir="ltr">
              {appRelease.sha256}
            </code>
          </div>
        </section>

        <section className="app-section" aria-labelledby="app-release-changes-title">
          <h2 className="app-section__title" id="app-release-changes-title">
            {fillTemplate(copy.releaseChangesTitle, values)}
          </h2>
          <div className="app-card">
            <ul className="app-check-list">
              {copy.releaseChanges.map((point) => (
                <li key={point}>
                  <span className="app-check-list__icon">
                    <CheckMark />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <p className="app-card__note">{fillTemplate(copy.aabNote, values)}</p>
          </div>
        </section>

        <section className="app-section" aria-labelledby="app-auth-title">
          <h2 className="app-section__title" id="app-auth-title">
            {copy.authTitle}
          </h2>
          <div className="app-card app-card--auth">
            <p className="app-card__lead">{copy.authLead}</p>
            <ul className="app-check-list">
              {copy.authPoints.map((point) => (
                <li key={point}>
                  <span className="app-check-list__icon">
                    <CheckMark />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <p className="app-card__note">{copy.authNote}</p>
          </div>
        </section>

        <section className="app-section" aria-labelledby="app-install-title">
          <h2 className="app-section__title" id="app-install-title">
            {copy.installTitle}
          </h2>
          <ol className="app-steps">
            {copy.installSteps.map((step) => (
              <li key={step} className="app-steps__item">
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="app-section" aria-labelledby="app-links-title">
          <h2 className="app-section__title" id="app-links-title">
            {copy.linksTitle}
          </h2>
          <ul className="app-links">
            {copy.links.map((link) => (
              <li key={link.label} className="app-links__item">
                <a
                  className="app-links__link"
                  href={link.href}
                  {...(link.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {link.label}
                </a>
                <p className="app-links__note">{fillTemplate(link.note, values)}</p>
              </li>
            ))}
          </ul>
        </section>

        <p className="app-privacy-link">
          {copy.privacyLead}{' '}
          <a href="/app/privacy">{copy.privacyLink}</a>.
        </p>
      </Container>
    </div>
  )
}
