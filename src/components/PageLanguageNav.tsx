import { Link } from 'react-router-dom'
import { LEGAL_LANGUAGES, legalPath, type LegalLanguage } from '../lib/legal'

interface PageLanguageNavProps {
  /** Page path without a language prefix, for example "/app". */
  path: string
  language: LegalLanguage
  label: string
}

// Language tabs for the localized landing pages. They reuse the legal-page
// switcher markup and the `?lang=` model, so no new routing is introduced.
export function PageLanguageNav({ path, language, label }: PageLanguageNavProps) {
  return (
    <nav className="language-switcher landing-lang" aria-label={label}>
      {LEGAL_LANGUAGES.map((option) =>
        option.code === language ? (
          <span
            key={option.code}
            className="language-switcher__item is-current"
            aria-current="page"
            lang={option.code}
          >
            {option.label}
          </span>
        ) : (
          <Link
            key={option.code}
            className="language-switcher__item"
            to={legalPath(path, option.code)}
            lang={option.code}
            hrefLang={option.code}
          >
            {option.label}
          </Link>
        ),
      )}
    </nav>
  )
}
