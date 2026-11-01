import { describe, expect, it } from 'vitest'
import { slugify } from '../admin/components/ArticleEditor/slug'

// Manual Russian translations are authored in the admin editor. The editor
// derives a slug from the title, so Cyrillic titles must produce a Latin,
// URL-safe slug instead of collapsing to the 'article' fallback (which would
// collide across Russian articles because slugs are unique per language).
describe('admin slugify (manual Russian translations)', () => {
  it('transliterates Russian titles to Latin', () => {
    expect(slugify('Привет мир')).toBe('privet-mir')
    expect(slugify('Русский язык')).toBe('russkiy-yazyk')
    expect(slugify('Объект')).toBe('obekt')
    expect(slugify('Ёлка')).toBe('elka')
  })

  it('handles uppercase Cyrillic', () => {
    expect(slugify('ПРИВЕТ')).toBe('privet')
  })

  it('handles mixed Latin, digits and Cyrillic', () => {
    expect(slugify('iPhone 20 для России')).toBe('iphone-20-dlya-rossii')
  })

  it('handles punctuation and repeated separators', () => {
    expect(slugify('Привет,   мир!!!')).toBe('privet-mir')
    expect(slugify('Новости — технологий')).toBe('novosti-tekhnologiy')
    expect(slugify('Йошкар-Ола')).toBe('yoshkar-ola')
  })

  it('never leaves Cyrillic characters in the slug', () => {
    const slug = slugify('Новости технологий 2026')
    expect(slug).not.toMatch(/[а-яё]/i)
    expect(slug).toBe('novosti-tekhnologiy-2026')
  })

  it('preserves the existing Arabic transliteration', () => {
    expect(slugify('اختبار')).toBe('akhtbar')
  })

  it('preserves the existing Latin behaviour', () => {
    expect(slugify('Hello World')).toBe('hello-world')
    expect(slugify('Café déjà vu')).toBe('cafe-deja-vu')
  })

  it('still falls back for titles with no usable characters', () => {
    expect(slugify('!!!')).toBe('article')
  })
})
