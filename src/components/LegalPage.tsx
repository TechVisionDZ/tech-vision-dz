import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Container } from './Container'
import { legalPath, type LegalLanguage } from '../lib/legal'

export interface LegalSection {
  id: string
  title: string
  content: ReactNode
}

export interface LegalRelatedLink {
  path: string
  label: string
}

interface LegalPageProps {
  language: LegalLanguage
  basePath: string
  title: string
  eyebrow: string
  intro: ReactNode
  lastUpdatedLabel: string
  lastUpdatedIso: string
  lastUpdatedText: string
  tocLabel: string
  relatedTitle: string
  relatedLinks: LegalRelatedLink[]
  sections: LegalSection[]
}

// Shared layout for long-form legal documents. It keeps the reading column
// narrow, provides an in-page table of contents, and makes every internal link
// language-aware so switching between the legal pages never drops ?lang=en.
export function LegalPage({
  language,
  basePath,
  title,
  eyebrow,
  intro,
  lastUpdatedLabel,
  lastUpdatedIso,
  lastUpdatedText,
  tocLabel,
  relatedTitle,
  relatedLinks,
  sections,
}: LegalPageProps) {
  const isEnglish = language === 'en'
  const direction = isEnglish ? 'ltr' : 'rtl'

  return (
    <div className="page-section">
      <Container>
        <article className="legal-page" lang={language} dir={direction}>
          <div className="legal-page__layout">
            <aside className="legal-page__aside">
              <nav className="legal-toc" aria-labelledby="legal-toc-title">
                <p className="legal-toc__title" id="legal-toc-title">
                  {tocLabel}
                </p>
                <ol>
                  {sections.map((section) => (
                    <li key={section.id}>
                      <a href={`#${section.id}`}>{section.title}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            </aside>

            <div className="legal-page__doc">
              <header className="legal-page__header">
                <div className="legal-page__top">
                  <p className="legal-page__eyebrow">{eyebrow}</p>
                  <nav
                    className="language-switcher legal-page__lang"
                    aria-label={isEnglish ? 'Choose language' : 'اختر اللغة'}
                  >
                    {isEnglish ? (
                      <>
                        <Link
                          className="language-switcher__item"
                          to={legalPath(basePath, 'ar')}
                          lang="ar"
                          hrefLang="ar"
                        >
                          العربية
                        </Link>
                        <span
                          className="language-switcher__item is-current"
                          aria-current="page"
                          lang="en"
                        >
                          English
                        </span>
                      </>
                    ) : (
                      <>
                        <span
                          className="language-switcher__item is-current"
                          aria-current="page"
                          lang="ar"
                        >
                          العربية
                        </span>
                        <Link
                          className="language-switcher__item"
                          to={legalPath(basePath, 'en')}
                          lang="en"
                          hrefLang="en"
                        >
                          English
                        </Link>
                      </>
                    )}
                  </nav>
                </div>

                <h1>{title}</h1>
                <div className="legal-page__lead">{intro}</div>

                <p className="legal-page__updated">
                  <span>{lastUpdatedLabel}:</span>{' '}
                  <time dateTime={lastUpdatedIso}>{lastUpdatedText}</time>
                </p>
              </header>

              <div className="legal-page__body">
                {sections.map((section) => (
                  <section
                    key={section.id}
                    id={section.id}
                    className="legal-section"
                    aria-labelledby={`${section.id}-heading`}
                  >
                    <h2 id={`${section.id}-heading`}>{section.title}</h2>
                    <div className="legal-section__content">
                      {section.content}
                    </div>
                  </section>
                ))}
              </div>

              <footer
                className="legal-page__related"
                aria-labelledby="legal-related-title"
              >
                <h2
                  className="legal-page__related-title"
                  id="legal-related-title"
                >
                  {relatedTitle}
                </h2>
                <div className="legal-page__related-links">
                  {relatedLinks.map((link) => (
                    <Link
                      key={link.path}
                      to={legalPath(link.path, language)}
                      className="button button--secondary button--sm"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </footer>
            </div>
          </div>
        </article>
      </Container>
    </div>
  )
}
