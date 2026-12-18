import {
  LEGAL_LANGUAGES,
  type LegalLanguage,
} from '../lib/legal'

interface TechyPlayerLanguageSwitcherProps {
  language: LegalLanguage
  onChange: (language: LegalLanguage) => void
  label: string
}

export function TechyPlayerLanguageSwitcher({
  language,
  onChange,
  label,
}: TechyPlayerLanguageSwitcherProps) {
  return (
    <nav className="notey-lang" aria-label={label}>
      {LEGAL_LANGUAGES.map((option) => (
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
