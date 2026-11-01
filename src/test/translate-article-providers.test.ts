import { describe, expect, it } from 'vitest'
import {
  buildPrompts,
  type TranslationTarget,
  type TranslationText,
} from '../../supabase/functions/translate-article/_shared/providers'

const SOURCE: TranslationText = {
  title: 'اختبار',
  slug: 'ikhtibar',
  excerpt: 'ملخص',
  body: '<p>محتوى المقال</p>',
  seoTitle: null,
  metaDescription: null,
  keywords: null,
}

const ENGLISH_INSTRUCTION =
  'Target language: English. Produce natural, professional technology-news English. When a neutral English term or the established brand name exists, prefer it.'

const FRENCH_INSTRUCTION =
  'Target language: French. Produce natural, professional technology-news French. When a neutral French term or the established brand name exists, prefer it.'

const MSA_INSTRUCTION =
  'Target language: Modern Standard Arabic (MSA, العربية الفصحى).'

function target(overrides: Partial<TranslationTarget>): TranslationTarget {
  return {
    languageCode: 'en',
    languageName: 'English',
    nativeName: 'English',
    isMsa: false,
    ...overrides,
  }
}

function systemPromptFor(targetLanguage: TranslationTarget): string {
  return buildPrompts(SOURCE, targetLanguage).systemPrompt
}

describe('translate-article target instructions', () => {
  it('keeps the existing English instructions unchanged', () => {
    const prompt = systemPromptFor(
      target({
        languageCode: 'en',
        languageName: 'English',
        nativeName: 'English',
      }),
    )

    expect(prompt).toContain(ENGLISH_INSTRUCTION)
    expect(prompt).not.toContain('Target language: Russian')
  })

  it('keeps the existing French instructions unchanged', () => {
    const prompt = systemPromptFor(
      target({
        languageCode: 'fr',
        languageName: 'French',
        nativeName: 'Français',
      }),
    )

    expect(prompt).toContain(FRENCH_INSTRUCTION)
    expect(prompt).not.toContain('Target language: Russian')
  })

  it('keeps the existing Modern Standard Arabic instructions unchanged', () => {
    const prompt = systemPromptFor(
      target({
        languageCode: 'ar',
        languageName: 'Arabic',
        nativeName: 'العربية الفصحى',
        isMsa: true,
      }),
    )

    expect(prompt).toContain(MSA_INSTRUCTION)
    expect(prompt).toContain('Do not use dialect, slang or Darija.')
    expect(prompt).toContain(
      'English product/brand names exactly as written',
    )
    expect(prompt).not.toContain('Target language: Russian')
  })

  it('uses the configured language name for unknown target languages', () => {
    const prompt = systemPromptFor(
      target({
        languageCode: 'de',
        languageName: 'German',
        nativeName: 'Deutsch',
      }),
    )

    expect(prompt).toContain('Target language: German.')
    expect(prompt).not.toContain(FRENCH_INSTRUCTION)
    expect(prompt).not.toContain('Target language: French')
    expect(prompt).not.toContain('Target language: Russian')
  })

  it('falls back to the native name or code when the language name is blank', () => {
    const withNativeName = systemPromptFor(
      target({
        languageCode: 'de',
        languageName: '   ',
        nativeName: 'Deutsch',
      }),
    )
    expect(withNativeName).toContain('Target language: Deutsch.')

    const withCodeOnly = systemPromptFor(
      target({
        languageCode: 'de',
        languageName: '',
        nativeName: '',
      }),
    )
    expect(withCodeOnly).toContain('Target language: de.')
  })
})
