import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { PageLanguageNav } from '../components/PageLanguageNav'
import { noorRelease } from '../lib/noor-release'
import { NOOR_LANDING } from '../lib/noor-landing-content'
import { fillTemplate } from '../lib/app-landing-content'
import { NOOR_PRIVACY_PATH } from '../lib/noor-routes'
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
import { getAppDownloadSeed, getAppDownloadTotal, recordAppDownload, NOOR_APP_KEY } from '../lib/supabase/queries/appDownloadStats'

const APP_ICON = '/images/noor-app-icon-512.png'

const APKPURE_URL = 'https://apkpure.com/p/dz.techvision.noor'

const RELEASE_DATE = noorRelease.publishedAt.slice(0, 10)

const IDENTITY_PALETTE = ['#0F766E', '#10B981', '#34D399']

const ICON_ALT: Record<LegalLanguage, string> = {
  ar: 'أيقونة تطبيق NOOR',
  en: 'NOOR app icon',
  fr: 'Icône de l’application NOOR',
  ru: 'Значок приложения NOOR',
}

const BREADCRUMB_HOME: Record<LegalLanguage, string> = {
  ar: 'الرئيسية',
  en: 'Home',
  fr: 'Accueil',
  ru: 'Главная',
}

interface CopyValueButtonProps {
  value: string
  ariaLabel: string
  copyLabel: string
  copiedLabel: string
  copiedNote: string
  failedNote: string
}

function CopyValueButton({
  value,
  ariaLabel,
  copyLabel,
  copiedLabel,
  copiedNote,
  failedNote,
}: CopyValueButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable')
      }
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="noor-sha__actions">
      <button
        type="button"
        className="button button--secondary button--sm"
        onClick={() => {
          void copy()
        }}
        aria-label={ariaLabel}
      >
        {status === 'copied' ? copiedLabel : copyLabel}
      </button>
      <span className="noor-sha__status" role="status" aria-live="polite">
        {status === 'copied' ? copiedNote : status === 'error' ? failedNote : ''}
      </span>
    </div>
  )
}

export function NoorPage() {
  const [searchParams] = useSearchParams()
  const language = resolveLegalLanguage(searchParams.get('lang'))
  const copy = NOOR_LANDING[language]
  const direction =
    LEGAL_LANGUAGES.find((option) => option.code === language)?.dir ?? 'rtl'
  const values = {
    version: noorRelease.version,
    releaseTag: noorRelease.releaseTag,
    releaseUrl: noorRelease.releaseUrl,
  }
  // The generated release label is Arabic; other languages state the size in MB.
  const apkSize =
    language === 'ar'
      ? noorRelease.apkSizeLabel
      : `${(noorRelease.apkSizeBytes / 1000000).toFixed(2)} MB`

  const [noorCount, setNoorCount] = useState<number>(getAppDownloadSeed(NOOR_APP_KEY))
  const [noorBusy, setNoorBusy] = useState(false)

  useEffect(() => {
    let active = true
    void (async () => {
      const total = await getAppDownloadTotal(NOOR_APP_KEY)
      if (active && typeof total === 'number') setNoorCount(total)
    })()
    return () => { active = false }
  }, [])

  async function handleNoorDownload() {
    if (noorBusy) return
    setNoorBusy(true)
    const country = await getVisitorCountryCode()
    const next = await recordAppDownload(NOOR_APP_KEY, { sourcePath: '/Noor', countryCode: country })
    if (typeof next === 'number') setNoorCount(next)
    else setNoorCount((c) => c + 1)
    window.location.assign(noorRelease.releaseAssetUrl)
  }

  usePageMeta({
    title: copy.metaTitle,
    description: fillTemplate(copy.metaDescription, values),
    canonicalPath: '/Noor',
    languageCode: language,
    alternates: legalAlternates('/Noor'),
    ogImage: APP_ICON,
    ogType: 'website',
    twitterCard: 'summary',
    jsonLd: [
      softwareApplicationSchema({
        name: noorRelease.name,
        url: canonicalUrl('/Noor'),
        softwareVersion: noorRelease.version,
        operatingSystem: `${noorRelease.minAndroid} (API ${noorRelease.minSdk})`,
        applicationCategory: 'LifestyleApplication',
        fileSize: `${(noorRelease.apkSizeBytes / 1000000).toFixed(2)}MB`,
      }),
      breadcrumbSchema([
        { name: BREADCRUMB_HOME[language], path: '/' },
        { name: 'NOOR', path: '/Noor' },
      ]),
    ],
  })

  return (
    <div className="page-section app-page noor-page" lang={language} dir={direction}>
      <Container>
        <PageLanguageNav path="/Noor" language={language} label={copy.languageLabel} />

        <section className="app-hero noor-hero">
          <img
            className="app-hero__icon"
            src={APP_ICON}
            width={512}
            height={512}
            alt={ICON_ALT[language]}
          />
          <span className="app-hero__badge">{fillTemplate(copy.badge, values)}</span>
          <h1 className="app-hero__title">{copy.title}</h1>
          <p className="app-hero__subtitle">{fillTemplate(copy.subtitle, values)}</p>
          <div className="app-hero__actions">
            <button type="button" className="button button--primary button--lg" onClick={() => { void handleNoorDownload() }} disabled={noorBusy}>
              {fillTemplate(copy.downloadCta, values)}
            </button>
            <ButtonLink variant="secondary" size="lg" to="/go/release/noor-android">
              {copy.releaseCta}
            </ButtonLink>
          </div>
          <p className="app-hero__meta" dir="ltr">
            v{noorRelease.version} ({noorRelease.versionCode}) • APK •{' '}
            {noorRelease.minAndroid} • {apkSize}
          </p>
          <p className="app-hero__download-count" aria-live="polite"><strong>{noorCount.toLocaleString('en-US')}</strong> {copy.downloadsLabel}</p>
          <ul className="app-hero__facts">
            {copy.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="noor-identity-title">
          <h2 className="app-section__title" id="noor-identity-title">
            {copy.identityTitle}
          </h2>
          <p className="app-section__note">{fillTemplate(copy.identityNote, values)}</p>
          <div className="app-aurora noor-identity">
            <div className="app-aurora__grid">
              {copy.identityPoints.map((point) => (
                <div key={point.title} className="app-aurora__point">
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              ))}
            </div>
            <div className="app-aurora__palette">
              <span className="app-aurora__palette-label">{copy.paletteLabel}</span>
              <ul className="app-aurora__chips">
                {IDENTITY_PALETTE.map((value, index) => (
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

        <section
          className="app-section app-section--wide"
          aria-labelledby="noor-features-title"
        >
          <h2 className="app-section__title" id="noor-features-title">
            {copy.featuresTitle}
          </h2>
          <ul className="app-feature-grid">
            {copy.features.map((feature) => (
              <li key={feature.title} className="app-feature">
                <span className="app-feature__icon" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <h3 className="app-feature__title">{feature.title}</h3>
                  <p className="app-feature__body">{feature.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="noor-screens-title">
          <h2 className="app-section__title" id="noor-screens-title">
            {copy.screensTitle}
          </h2>
          <p className="app-section__note">{fillTemplate(copy.screensNote, values)}</p>
          <ul className="noor-screen-list">
            {copy.screens.map((screen) => (
              <li key={screen} className="noor-screen-list__item">
                {screen}
              </li>
            ))}
          </ul>
        </section>

        <section className="app-section" aria-labelledby="noor-notes-title">
          <h2 className="app-section__title" id="noor-notes-title">
            {fillTemplate(copy.whatsNewTitle, values)}
          </h2>
          <ul className="app-check-list">
            {copy.highlights.map((highlight) => (
              <li key={highlight}>
                <span className="app-check-list__icon" aria-hidden="true">
                  ✓
                </span>
                {highlight}
              </li>
            ))}
          </ul>
          <p className="app-section__note noor-notes__link">
            <a
              href={noorRelease.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.fullNotes}
            </a>
          </p>
        </section>

        <section className="app-section" aria-labelledby="noor-info-title">
          <h2 className="app-section__title" id="noor-info-title">
            {copy.infoTitle}
          </h2>
          <dl className="app-spec">
            <div className="app-spec__row">
              <dt>{copy.specLabels.appName}</dt>
              <dd>NOOR</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.platform}</dt>
              <dd>Android</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.version}</dt>
              <dd dir="ltr">{noorRelease.version}</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.versionCode}</dt>
              <dd dir="ltr">{noorRelease.versionCode}</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.minAndroid}</dt>
              <dd dir="ltr">
                {noorRelease.minAndroid} (API {noorRelease.minSdk})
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
                <code>{noorRelease.packageName}</code>
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.fileFormat}</dt>
              <dd dir="ltr">APK</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.apkFileName}</dt>
              <dd dir="ltr">{noorRelease.apkAssetName}</dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.apkSize}</dt>
              <dd dir="ltr">
                {noorRelease.apkSizeBytes.toLocaleString('en-US')} {copy.bytesUnit} (
                {apkSize})
              </dd>
            </div>
            <div className="app-spec__row">
              <dt>{copy.specLabels.publishedAt}</dt>
              <dd dir="ltr">{RELEASE_DATE}</dd>
            </div>
          </dl>
        </section>

        <section className="app-section" aria-labelledby="noor-download-title">
          <h2 className="app-section__title" id="noor-download-title">
            {copy.downloadTitle}
          </h2>
          <div className="app-download">
            <p className="app-download__lead">{fillTemplate(copy.downloadLead, values)}</p>
            <dl className="app-download__spec">
              <div>
                <dt>{copy.downloadSpecLabels.version}</dt>
                <dd dir="ltr">{noorRelease.version}</dd>
              </div>
              <div>
                <dt>{copy.downloadSpecLabels.versionCode}</dt>
                <dd dir="ltr">{noorRelease.versionCode}</dd>
              </div>
              <div>
                <dt>{copy.downloadSpecLabels.size}</dt>
                <dd dir="ltr">{apkSize}</dd>
              </div>
            </dl>
            <div className="app-download__actions">
              <button type="button" className="button button--primary button--lg" onClick={() => { void handleNoorDownload() }} disabled={noorBusy}>
                {fillTemplate(copy.downloadPrimary, values)}
              </button>
              <ButtonLink variant="secondary" size="lg" to="/go/release/noor-android">
                {copy.downloadRelease}
              </ButtonLink>
              <ButtonLink variant="secondary" size="lg" to={APKPURE_URL} target="_blank" rel="noopener noreferrer" aria-label={copy.apkpureAria}>
                {copy.downloadApkPure}
              </ButtonLink>
            </div>
            <p className="app-download__note">{fillTemplate(copy.downloadNote, values)}</p>
          </div>

          <div className="app-sha">
            <h3 className="app-sha__title">{copy.shaTitle}</h3>
            <p className="app-sha__text">{copy.shaText}</p>
            <code className="app-sha__value" dir="ltr">
              {noorRelease.sha256}
            </code>
            <CopyValueButton
              value={noorRelease.sha256}
              ariaLabel={copy.copyAria}
              copyLabel={copy.copyLabel}
              copiedLabel={copy.copied}
              copiedNote={copy.copyNote}
              failedNote={copy.copyFailed}
            />
          </div>

          <div className="app-sha noor-signing">
            <h3 className="app-sha__title">{copy.certTitle}</h3>
            <p className="app-sha__text">{copy.certText}</p>
            <code className="app-sha__value" dir="ltr">
              {noorRelease.signingCertificateSha256}
            </code>
            <CopyValueButton
              value={noorRelease.signingCertificateSha256}
              ariaLabel={copy.certCopyAria}
              copyLabel={copy.copyLabel}
              copiedLabel={copy.copied}
              copiedNote={copy.copyNote}
              failedNote={copy.copyFailed}
            />
          </div>
        </section>

        <section className="app-section" aria-labelledby="noor-security-title">
          <h2 className="app-section__title" id="noor-security-title">
            {copy.securityTitle}
          </h2>
          <div className="app-card app-card--auth">
            <p className="app-card__lead">{copy.securityLead}</p>
            <ul className="app-check-list">
              {copy.securityPoints.map((point) => (
                <li key={point}>
                  <span className="app-check-list__icon" aria-hidden="true">
                    ✓
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <p className="app-card__note">{copy.securityNote}</p>
          </div>
        </section>

        <section className="app-section" aria-labelledby="noor-install-title">
          <h2 className="app-section__title" id="noor-install-title">
            {copy.installTitle}
          </h2>
          <ol className="app-steps">
            {copy.installSteps.map((step) => (
              <li key={step} className="app-steps__item">
                {fillTemplate(step, values)}
              </li>
            ))}
          </ol>
        </section>

        <section className="app-section" aria-labelledby="noor-privacy-title">
          <h2 className="app-section__title" id="noor-privacy-title">
            {copy.privacyTitle}
          </h2>
          <p className="app-section__note">{copy.privacyNote}</p>
          <p>
            <a className="button button--secondary" href={NOOR_PRIVACY_PATH}>
              {copy.privacyButton}
            </a>
          </p>
        </section>

        <section className="app-section" aria-labelledby="noor-links-title">
          <h2 className="app-section__title" id="noor-links-title">
            {copy.linksTitle}
          </h2>
          <ul className="app-links">
            {copy.links.map((link) => (
              <li key={link.label} className="app-links__item">
                <a
                  className="app-links__link"
                  href={fillTemplate(link.href, values)}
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
          <a href={NOOR_PRIVACY_PATH}>{copy.privacyLink}</a>.
        </p>
      </Container>
    </div>
  )
}
