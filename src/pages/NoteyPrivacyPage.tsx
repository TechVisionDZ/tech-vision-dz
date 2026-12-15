import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Container } from '../components/Container'
import { NoteyLanguageSwitcher } from '../components/NoteyLanguageSwitcher'
import type { NoteyLanguage } from '../lib/notey-content'
import {
  noteyPrivacyCopy,
  type NoteyPolicySection,
} from '../lib/notey-privacy-content'
import { noteyRelease } from '../lib/notey-release'
import { NOTEY_HOME_PATH, NOTEY_PRIVACY_PATH, NOTEY_TERMS_PATH } from '../lib/notey-routes'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

const APP_ICON = '/images/notey-app-icon-512.png'
const CONTACT_EMAIL = 'privacy@techvisiondz.com'

const EFFECTIVE_DATES: Record<NoteyLanguage, string> = {
  ar: '10 ديسمبر 2026',
  en: 'December 10, 2026',
  fr: '10 décembre 2026',
  ru: '10 декабря 2026',
}

const TERMS_LABELS: Record<NoteyLanguage, string> = {
  ar: 'شروط استخدام Notey',
  en: 'Notey Terms of Service',
  fr: 'Conditions d’utilisation de Notey',
  ru: 'Условия использования Notey',
}

// Renders `code` tokens inside policy prose without exposing raw backticks.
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

function PolicySection({ section }: { section: NoteyPolicySection }) {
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

export function NoteyPrivacyPage() {
  const [language, setLanguage] = useState<NoteyLanguage>('ar')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<NoteyLanguage>(language)
  const content = noteyPrivacyCopy[language]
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
    canonicalPath: NOTEY_PRIVACY_PATH,
    ogImage: APP_ICON,
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: 'الرئيسية', path: '/' },
        { name: noteyRelease.name, path: NOTEY_HOME_PATH },
        { name: content.title, path: NOTEY_PRIVACY_PATH },
      ]),
    ],
  })

  return (
    <div className="page-section app-policy-page notey-policy-page">
      <Container>
        <div className="notey-topbar">
          <a className="notey-topbar__back" href={NOTEY_HOME_PATH}>
            {noteyRelease.name}
          </a>
          <NoteyLanguageSwitcher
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
            alt="Notey"
          />
          <h1 ref={headingRef} tabIndex={-1}>
            {content.title}
          </h1>
          <p className="notey-policy__version">
            {content.versionTemplate
              .replaceAll('{version}', noteyRelease.version)
              .replaceAll('{versionCode}', String(noteyRelease.versionCode))
              .replaceAll('{minAndroid}', noteyRelease.minAndroid)
              .replaceAll('{minSdk}', String(noteyRelease.minSdk))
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
            <a href={NOTEY_TERMS_PATH}>{TERMS_LABELS[language]}</a>
            {' · '}
            <a href={NOTEY_HOME_PATH}>{content.backLabel}</a>
          </p>
        </article>
      </Container>
    </div>
  )
}
