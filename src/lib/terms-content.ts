import type { LegalLanguage } from './legal'

export interface TermsSection {
  id: string
  title: string
  paragraphs: string[]
  bullets?: string[]
  after?: string[]
}

export interface TermsContent {
  metaTitle: string
  metaDescription: string
  title: string
  tocLabel: string
  contentsLabel: string
  languageLabel: string
  versionTemplate: string
  privacyLead: string
  privacyLink: string
  contactLead: string
  backLabel: string
  sections: TermsSection[]
}

export type TermsCopy = Record<LegalLanguage, TermsContent>

export const TERMS_LAST_UPDATED: Record<LegalLanguage, string> = {
  ar: '15 ديسمبر 2026',
  en: 'December 15, 2026',
  fr: '15 décembre 2026',
  ru: '15 декабря 2026',
}

export const TERMS_LAST_UPDATED_ISO = '2026-12-15'

export function fillTermsTemplate(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)
}
