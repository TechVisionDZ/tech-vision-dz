import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Container } from '../components/Container'
import { TechyPlayerLanguageSwitcher } from '../components/TechyPlayerLanguageSwitcher'
import type { LegalLanguage } from '../lib/legal'
import {
  techyPlayerPrivacyCopy,
  type TechyPlayerPolicySection,
} from '../lib/techy-player-privacy-content'
import { techyPlayerRelease } from '../lib/techy-player-release'
import { TECHY_PLAYER_HOME_PATH, TECHY_PLAYER_PRIVACY_PATH, TECHY_PLAYER_TERMS_PATH } from '../lib/techy-player-routes'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const APP_ICON = '/images/techy-player-app-icon.jpeg'
const CONTACT_EMAIL = 'privacy@techvisiondz.com'

const EFFECTIVE_DATES: Record<LegalLanguage, string> = {
  ar: '29 أكتوبر 2026',
  en: 'October 29, 2026',
  fr: '29 octobre 2026',
  ru: '29 октября 2026',
}

const TERMS_LABELS: Record<LegalLanguage, string> = {
  ar: 'شروط استخدام Techy Player',
  en: 'Techy Player Terms of Use',
  fr: "Conditions d'utilisation de Techy Player",
  ru: 'Условия использования Techy Player',
}

function renderRich(text: string): ReactNode[] {
  return text.split(/`([^`]+)`/).map((part, index) =>
    index % 2 === 1 ? (
      <code dir="ltr" key={`${part}-${index}`}>
        {part}
      </code>
    ) : (
      part
    ),
  )
}

function PolicySection({ section }: { section: TechyPlayerPolicySection }) {
  return (
    <section id={section.id}>
      <h2>{section.title}</h2>
      {section.paragraphs.map((paragraph) => (
        <p key={paragraph}>{renderRich(paragraph)}</p>
      ))}
      {section.bullets && (
        <ul>
          {section.bullets.map((item) => (
            <li key={item}>{renderRich(item)}</li>
          ))}
        </ul>
      )}
      {section.after?.map((paragraph) => (
        <p key={paragraph}>{renderRich(paragraph)}</p>
      ))}
    </section>
  )
}

export function TechyPlayerPrivacyPage() {
  const [language, setLanguage] = useState<LegalLanguage>('ar')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<LegalLanguage>(language)
  const content = techyPlayerPrivacyCopy[language]
  const isRtl = language === 'ar'
  const effectiveDate = EFFECTIVE_DATES[language]

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  usePageMeta({
    title: content.metaTitle,
    description: content.metaDescription,
    canonicalPath: TECHY_PLAYER_PRIVACY_PATH,
    ogImage: APP_ICON,
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: 'الرئيسية', path: '/' },
        { name: techyPlayerRelease.name, path: TECHY_PLAYER_HOME_PATH },
        { name: content.title, path: TECHY_PLAYER_PRIVACY_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-policy-page notey-policy-page">
      <Container>
        <div className="notey-topbar">
          <a className="notey-topbar__back" href={TECHY_PLAYER_HOME_PATH}>
            {techyPlayerRelease.name}
          </a>
          <TechyPlayerLanguageSwitcher
            language={language}
            onChange={setLanguage}
            label={content.metaTitle}
          />
        </div>

        <article
          className="static-page app-policy notey-policy"
          lang={language}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <img
            className="notey-policy__icon"
            src={APP_ICON}
            width={72}
            height={72}
            alt="Techy Player"
            style={{ borderRadius: '16px', objectFit: 'cover' }}
          />
          <h1 ref={headingRef} tabIndex={-1}>
            {content.title}
          </h1>
          <p className="notey-policy__version">
            {content.versionTemplate
              .replaceAll('{app}', techyPlayerRelease.name)
              .replaceAll('{package}', techyPlayerRelease.packageName)
              .replaceAll('{version}', techyPlayerRelease.version)
              .replaceAll('{versionCode}', String(techyPlayerRelease.versionCode))
              .replaceAll('{minAndroid}', techyPlayerRelease.minAndroid)
              .replaceAll('{minSdk}', String(techyPlayerRelease.minSdk))
              .replaceAll('{date}', effectiveDate)}
          </p>

          <nav className="notey-policy__toc" aria-label={content.tocTitle}>
            <h2 className="notey-policy__toc-title">{content.tocTitle}</h2>
            <ol>
              {content.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="static-page__body app-policy__body notey-policy__body">
            {content.sections.map((section) => (
              <PolicySection key={section.id} section={section} />
            ))}
          </div>

          <p className="notey-policy__contact">
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            {' · '}
            <a href={TECHY_PLAYER_TERMS_PATH}>{TERMS_LABELS[language]}</a>
            {' · '}
            <a href={TECHY_PLAYER_HOME_PATH}>{content.backLabel}</a>
          </p>
        </article>
      </Container>
    </div>
  )
}
