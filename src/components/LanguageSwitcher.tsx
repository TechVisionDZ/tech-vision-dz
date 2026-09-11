import { Link } from 'react-router-dom'
import {
  DEFAULT_LANGUAGE,
  TARGET_LANGUAGES,
  isSourceLanguage,
  languageDisplayName,
  type LanguageCode,
} from '../lib/locale'

export interface AlternateLink {
  languageCode: LanguageCode
  slug: string
}

interface LanguageSwitcherProps {
  currentLanguage: LanguageCode
  alternates: AlternateLink[]
}

// Inline language switcher for article pages. Only completed translations are
// linked; target languages that do not exist yet render as disabled so the
// reader knows they are coming. The source language (Algerian Darija) keeps
// the unprefixed URL.
export function LanguageSwitcher({
  currentLanguage,
  alternates,
}: LanguageSwitcherProps) {
  const available = new Map(
    alternates.map((a) => [a.languageCode, a]),
  )

  const options: LanguageCode[] = [DEFAULT_LANGUAGE, ...TARGET_LANGUAGES]

  return (
    <nav className="language-switcher" aria-label="اختر لغة المقال">
      {options.map((code) => {
        const alternate = available.get(code)
        const isCurrent = code === currentLanguage
        const path = () => {
          if (isSourceLanguage(code)) {
            return `/article/${alternate?.slug ?? ''}`
          }
          return `/${code}/article/${alternate?.slug ?? ''}`
        }
        if (isCurrent || !alternate) {
          return (
            <span
              key={code}
              aria-current={isCurrent ? 'page' : undefined}
              aria-disabled={!alternate}
              className={
                isCurrent ? 'language-switcher__item is-current' : 'language-switcher__item'
              }
            >
              {languageDisplayName(code)}
            </span>
          )
        }
        return (
          <Link
            key={code}
            to={path()}
            className="language-switcher__item"
            lang={code}
          >
            {languageDisplayName(code)}
          </Link>
        )
      })}
    </nav>
  )
}