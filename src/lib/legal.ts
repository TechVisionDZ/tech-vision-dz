// Shared metadata for the legal pages (Terms and Copyright).
//
// The rest of the static pages use Arabic as the default language and serve an
// English version through the `?lang=en` query parameter (see
// PrivacyPolicyPage). The legal pages follow the same convention so they do not
// introduce a second routing or translation system.

import type { LanguageAlternate } from './usePageMeta'

export type LegalLanguage = 'ar' | 'en'

// Keep this in sync with the visible "last updated" text on both legal pages.
export const LEGAL_LAST_UPDATED = {
  iso: '2026-10-29',
  ar: '29 أكتوبر 2026',
  en: '29 October 2026',
} as const

// Returns the public URL for a legal page in the requested language. Arabic is
// the default and keeps the unprefixed path; English uses the query parameter
// already used by the privacy policy page.
export function legalPath(path: string, language: LegalLanguage): string {
  return language === 'en' ? `${path}?lang=en` : path
}

// Self-referencing canonical URLs for each language plus the hreflang pair.
// The Arabic URL is the x-default (see usePageMeta).
export function legalAlternates(path: string): LanguageAlternate[] {
  return [
    { languageCode: 'ar', href: path },
    { languageCode: 'en', href: `${path}?lang=en` },
  ]
}
