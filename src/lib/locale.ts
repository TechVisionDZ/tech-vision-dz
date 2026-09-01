// Centralized language handling.
//
// The app currently ships with a single default language (Arabic). Provide a
// single source of truth and a seam for future multi-language support: pages
// resolve their active language from this module instead of hard-coding 'ar',
// so introducing a locale toggle/router later touches one place.
//
// `resolveLanguage()` honors an optional `?lang=<code>` query parameter when it
// is a known language code, and otherwise falls back to the default. When a
// real locale mechanism (router-based) is introduced, this helper is the single
// call site to update.

export const DEFAULT_LANGUAGE = 'ar'
export const SUPPORTED_LANGUAGES = ['ar'] as const
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]

export function isSupportedLanguage(value: string): value is LanguageCode {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(value)
}

// Honors an optional `?lang=` query parameter for supported languages; default
// is 'ar'. Returns a LanguageCode so callers can feed it straight to queries.
export function resolveLanguage(
  queryLang: string | undefined | null,
): LanguageCode {
  if (queryLang && isSupportedLanguage(queryLang)) {
    return queryLang as LanguageCode
  }
  return DEFAULT_LANGUAGE
}
