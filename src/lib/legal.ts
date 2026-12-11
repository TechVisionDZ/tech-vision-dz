// Shared metadata for the long-form legal pages.
//
// Arabic is the default and keeps the unprefixed path; every other supported
// language uses the `?lang=` query parameter already used by the privacy
// policy page. This keeps one routing model for every legal document while
// letting the chosen language survive navigation between them.

import type { LanguageAlternate } from './usePageMeta'

export type LegalLanguage = 'ar' | 'en' | 'fr' | 'ru'

export interface LegalLanguageOption {
  code: LegalLanguage
  label: string
  dir: 'rtl' | 'ltr'
}

export const LEGAL_LANGUAGES: LegalLanguageOption[] = [
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'ru', label: 'Русский', dir: 'ltr' },
]

export function resolveLegalLanguage(value: string | null): LegalLanguage {
  return value === 'en' || value === 'fr' || value === 'ru' ? value : 'ar'
}

// Keep this in sync with the visible "last updated" text on the legal pages.
export const LEGAL_LAST_UPDATED = {
  iso: '2026-10-29',
  ar: '29 أكتوبر 2026',
  en: '29 October 2026',
  fr: '29 octobre 2026',
  ru: '29 октября 2026',
} as const

// Returns the public URL for a legal page in the requested language. Arabic is
// the default and keeps the unprefixed path.
export function legalPath(path: string, language: LegalLanguage): string {
  return language === 'ar' ? path : `${path}?lang=${language}`
}

// Self-referencing canonical URLs for each language plus the hreflang set.
// The Arabic URL is the x-default (see usePageMeta).
export function legalAlternates(path: string): LanguageAlternate[] {
  return [
    { languageCode: 'ar', href: path },
    { languageCode: 'en', href: `${path}?lang=en` },
    { languageCode: 'fr', href: `${path}?lang=fr` },
    { languageCode: 'ru', href: `${path}?lang=ru` },
  ]
}
