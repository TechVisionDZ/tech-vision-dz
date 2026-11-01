// Centralized language handling.
//
// TECH VISION DZ uses Algerian Darija ('arq') as the source language. Authors
// write source content once; the Edge Function translates it to MSA ('ar'),
// English ('en') and French ('fr'). Russian ('ru') is a supported public
// language authored manually in the admin editor, never machine-translated.
// The DB code 'arq' is internal-only — SEO tags must never expose 'arq' to
// crawlers; use the helpers in this module.

export const DEFAULT_LANGUAGE = 'arq' as const
export const TARGET_LANGUAGES = ['ar', 'en', 'fr', 'ru'] as const
export const SUPPORTED_LANGUAGES = [DEFAULT_LANGUAGE, ...TARGET_LANGUAGES] as const
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]

export function isSupportedLanguage(value: string): value is LanguageCode {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(value)
}

export function isSourceLanguage(code: string): boolean {
  return code === DEFAULT_LANGUAGE
}

// ---- SEO / HTML helpers ----------------------------------------------------
// Google hreflang requires ISO 639-1 + optional ISO 3166-1 Alpha-2; 'arq' is
// NOT valid. Map DB codes to their SEO equivalents; og:locale uses underscores.

export function seoLanguageCode(code: LanguageCode): string {
  switch (code) {
    case 'arq':
      return 'ar-DZ'
    case 'ru':
      return 'ru'
    default:
      return code
  }
}

export function ogLocaleCode(code: LanguageCode): string {
  switch (code) {
    case 'arq':
      return 'ar_DZ'
    case 'ar':
      return 'ar'
    case 'en':
      return 'en_US'
    case 'fr':
      return 'fr_FR'
    case 'ru':
      return 'ru_RU'
    default:
      return code
  }
}

export function htmlLang(code: LanguageCode): string {
  return seoLanguageCode(code)
}

export function htmlDir(code: LanguageCode): 'rtl' | 'ltr' {
  return code === 'arq' || code === 'ar' ? 'rtl' : 'ltr'
}

export function languageDisplayName(code: LanguageCode): string {
  switch (code) {
    case 'arq':
      return 'الدارجة الجزائرية'
    case 'ar':
      return 'العربية الفصحى'
    case 'en':
      return 'English'
    case 'fr':
      return 'Français'
    case 'ru':
      return 'Русский'
    default:
      return code
  }
}

// Honors an optional `?lang=` query parameter for supported languages; default
// is DEFAULT_LANGUAGE (Algerian Darija). Returns a LanguageCode so callers can
// feed it straight to queries.
export function resolveLanguage(
  queryLang: string | undefined | null,
): LanguageCode {
  if (queryLang && isSupportedLanguage(queryLang)) {
    return queryLang as LanguageCode
  }
  return DEFAULT_LANGUAGE
}