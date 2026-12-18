import { useEffect, useRef, useState } from 'react'
import { Container } from '../components/Container'
import { TechyPlayerLanguageSwitcher } from '../components/TechyPlayerLanguageSwitcher'
import {
  TECHY_PLAYER_LANDING,
} from '../lib/techy-player-content'
import { techyPlayerRelease } from '../lib/techy-player-release'
import { TECHY_PLAYER_HOME_PATH, TECHY_PLAYER_PRIVACY_PATH, TECHY_PLAYER_TERMS_PATH } from '../lib/techy-player-routes'
import { canonicalUrl } from '../lib/origin'
import { breadcrumbSchema, softwareApplicationSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'
import type { LegalLanguage } from '../lib/legal'

const APP_ICON = '/images/techy-player-app-icon.jpeg'

export function TechyPlayerPage() {
  const [language, setLanguage] = useState<LegalLanguage>('ar')
  const [shaStatus, setShaStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<LegalLanguage>(language)
  const copy = TECHY_PLAYER_LANDING[language]
  const isRtl = language === 'ar'

  const [downloadCount, setDownloadCount] = useState<number>(312)
  const [downloadBusy, setDownloadBusy] = useState(false)

  async function handleDownload() {
    if (downloadBusy) return
    setDownloadBusy(true)
    setDownloadCount((c) => c + 1)
    window.location.assign(techyPlayerRelease.downloadUrl)
    setDownloadBusy(false)
  }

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
      await navigator.clipboard.writeText(techyPlayerRelease.sha256)
      setShaStatus('copied')
    } catch {
      setShaStatus('error')
    }
  }

  const apkSize = `${(techyPlayerRelease.apkSizeBytes / 1000000).toFixed(2)} MB`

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
        name: techyPlayerRelease.name,
        url: canonicalUrl(TECHY_PLAYER_HOME_PATH),
        downloadUrl: techyPlayerRelease.downloadUrl,
        softwareVersion: techyPlayerRelease.version,
        operatingSystem: `${techyPlayerRelease.minAndroid} (API ${techyPlayerRelease.minSdk})`,
        applicationCategory: 'MultimediaApplication',
        fileSize: apkSize,
      }),
      breadcrumbSchema([
        { name: 'الرئيسية', path: '/' },
        { name: techyPlayerRelease.name, path: TECHY_PLAYER_HOME_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-page notey-page">
      <Container>
        <div className="notey-topbar">
          <span className="notey-topbar__brand">{techyPlayerRelease.name}</span>
          <TechyPlayerLanguageSwitcher
            language={language}
            onChange={setLanguage}
            label={copy.langSwitchLabel}
          />
        </div>

        <article lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="notey-body">
          <section className="notey-hero" aria-labelledby="techy-hero-title">
            <div className="notey-hero__stage" aria-hidden="true">
              <span className="notey-hero__glow" />
              <img
                className="notey-hero__mark"
                src={APP_ICON}
                alt=""
                width={160}
                height={160}
                style={{ borderRadius: '24px', objectFit: 'cover' }}
              />
              <span className="notey-hero__swatch notey-hero__swatch--gold" />
            </div>

            <div className="notey-hero__content">
              <span className="section-eyebrow">{copy.eyebrow}</span>
              <h1 id="techy-hero-title" ref={headingRef} tabIndex={-1} className="notey-hero__title">
                {copy.title}
              </h1>
              <p className="notey-hero__lead">{copy.subtitle}</p>

              <div className="notey-hero__actions">
                <button
                  type="button"
                  className="button button--primary button--lg"
                  onClick={() => {
                    void handleDownload()
                  }}
                  disabled={downloadBusy}
                >
                  {copy.downloadButton}
                </button>
                <span className="notey-hero__meta-badge">
                  {copy.versionLabel
                    .replaceAll('{version}', techyPlayerRelease.version)
                    .replaceAll('{versionCode}', String(techyPlayerRelease.versionCode))}
                  {' · '}
                  {copy.sizeLabel.replaceAll('{size}', apkSize)}
                </span>
              </div>

              <ul className="notey-hero__specs">
                <li>
                  {copy.minAndroidLabel
                    .replaceAll('{minAndroid}', techyPlayerRelease.minAndroid)
                    .replaceAll('{minSdk}', String(techyPlayerRelease.minSdk))}
                </li>
                <li>{copy.packageNameLabel.replaceAll('{packageName}', techyPlayerRelease.packageName)}</li>
                <li>
                  📥 {downloadCount} {language === 'ar' ? 'عملية تحميل' : language === 'fr' ? 'téléchargements' : language === 'ru' ? 'загрузок' : 'downloads'}
                </li>
              </ul>
            </div>
          </section>

          <section className="notey-features" aria-labelledby="techy-features-title">
            <h2 id="techy-features-title" className="notey-section-title">
              {copy.featuresTitle}
            </h2>
            <div className="notey-features__grid">
              {copy.features.map((feature) => (
                <div key={feature.title} className="notey-feature-card">
                  <h3 className="notey-feature-card__title">{feature.title}</h3>
                  <p className="notey-feature-card__desc">{feature.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="notey-security" aria-labelledby="techy-security-title">
            <h2 id="techy-security-title" className="notey-section-title">
              {copy.securityTitle}
            </h2>
            <p className="notey-security__desc">{copy.securityDescription}</p>

            <div className="notey-sha">
              <span className="notey-sha__label">{copy.shaLabel}</span>
              <code className="notey-sha__code" dir="ltr">
                {techyPlayerRelease.sha256}
              </code>
              <div className="notey-sha__actions">
                <button
                  type="button"
                  className="button button--secondary button--sm"
                  onClick={() => {
                    void copySha()
                  }}
                >
                  {shaStatus === 'copied' ? copy.shaCopied : shaStatus === 'error' ? copy.shaError : copy.shaCopy}
                </button>
              </div>
            </div>
          </section>

          <footer className="notey-footer-links">
            <a href={TECHY_PLAYER_PRIVACY_PATH}>{copy.privacyLinkText}</a>
            {' · '}
            <a href={TECHY_PLAYER_TERMS_PATH}>{copy.termsLinkText}</a>
            {' · '}
            <a href="https://github.com/TechVisionDZ/techy-player" target="_blank" rel="noopener noreferrer">
              {copy.githubLinkText}
            </a>
            {' · '}
            <a href="/">TECH VISION DZ</a>
          </footer>
        </article>
      </Container>
    </div>
  )
}
