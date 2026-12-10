import {
  NOTEY_LANGUAGES,
  type NoteyLanguage,
} from '../lib/notey-content'

interface NoteyLanguageSwitcherProps {
  language: NoteyLanguage
  onChange: (language: NoteyLanguage) => void
  label: string
}

export function NoteyLanguageSwitcher({
  language,
  onChange,
  label,
}: NoteyLanguageSwitcherProps) {
  return (
    <nav className="notey-lang" aria-label={label}>
      {NOTEY_LANGUAGES.map((option) => (
        <button
          key={option.code}
          type="button"
          className="notey-lang__button"
          lang={option.code}
          aria-pressed={language === option.code}
          onClick={() => onChange(option.code)}
        >
          {option.label}
        </button>
      ))}
    </nav>
  )
}
