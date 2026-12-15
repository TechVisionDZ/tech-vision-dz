import { useEffect, useRef, useState } from 'react'
import { Container } from './Container'
import { PolicySectionList } from './PolicySectionList'
import { LEGAL_LANGUAGES, type LegalLanguage } from '../lib/legal'
import {
  TERMS_LAST_UPDATED,
  fillTermsTemplate,
  type TermsCopy,
} from '../lib/terms-content'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

export interface TermsDocumentProps {
  copy: TermsCopy
  termsPath: string
  privacyPath: string
  homePath: string
  appName: string
  packageName: string
  version: string
  versionCode: number
  minAndroid: string
  minSdk: number
  contactEmail: string
  ogImage?: string
  className?: string
}

export function TermsDocument({
  copy,
  termsPath,
  privacyPath,
  homePath,
  appName,
  packageName,
  version,
  versionCode,
  minAndroid,
  minSdk,
  contactEmail,
  ogImage,
  className,
}: TermsDocumentProps) {
  const [language, setLanguage] = useState<LegalLanguage>('ar')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<LegalLanguage>(language)
  const content = copy[language]
  const isRtl = language === 'ar'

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
    canonicalPath: termsPath,
    ogImage,
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: 'الرئيسية', path: '/' },
        { name: appName, path: homePath },
        { name: content.title, path: termsPath },
      ]),
    ],
  })

  return (
    <div
      className={`page-section app-policy-page${className ? ` ${className}` : ''}`}
    >
      <Container>
        <article
          className="static-page app-policy"
          lang={language}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <nav
            className="app-policy__switch"
            aria-label={content.languageLabel}
          >
            {LEGAL_LANGUAGES.map((option) => (
              <button
                key={option.code}
                type="button"
                className="app-policy__lang-button"
                lang={option.code}
                aria-pressed={language === option.code}
                onClick={() => setLanguage(option.code)}
              >
                {option.label}
              </button>
            ))}
          </nav>

          <h1 ref={headingRef} tabIndex={-1}>
            {content.title}
          </h1>

          <p className="app-policy__version">
            {fillTermsTemplate(content.versionTemplate, {
              app: appName,
              package: packageName,
              version,
              versionCode: String(versionCode),
              minAndroid,
              minSdk: String(minSdk),
              date: TERMS_LAST_UPDATED[language],
            })}
          </p>

          <p className="app-policy__version">
            {content.privacyLead}{' '}
            <a href={privacyPath}>{content.privacyLink}</a>.
          </p>

          <nav className="app-policy__toc" aria-label={content.tocLabel}>
            <h2 className="app-policy__toc-title">{content.contentsLabel}</h2>
            <ol>
              {content.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="static-page__body app-policy__body">
            <PolicySectionList sections={content.sections} />
          </div>

          <p className="app-policy__version">
            {content.contactLead}{' '}
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.{' '}
            <a href={homePath}>{content.backLabel}</a>.
          </p>
        </article>
      </Container>
    </div>
  )
}
