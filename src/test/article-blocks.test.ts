import { describe, expect, it } from 'vitest'
import { parseArticleLines, parseEmbedUrl, serializeEmbedLine } from '../lib/embeds/parse'
import { splitTextLinks } from '../lib/articleText'

describe('parseArticleLines block shapes', () => {
  it('turns heading markers into headings', () => {
    const blocks = parseArticleLines(['## عنوان فرعي', '### عنوان أصغر', 'نص'])
    expect(blocks[0]).toEqual({ type: 'heading', level: 2, text: 'عنوان فرعي' })
    expect(blocks[1]).toEqual({ type: 'heading', level: 3, text: 'عنوان أصغر' })
    expect(blocks[2]).toEqual({ type: 'paragraph', text: 'نص' })
  })

  it('groups consecutive bullets into one list', () => {
    const blocks = parseArticleLines(['مقدمة', '- أول', '* ثاني', '', '- ثالث'])
    expect(blocks).toEqual([
      { type: 'paragraph', text: 'مقدمة' },
      { type: 'list', ordered: false, items: ['أول', 'ثاني'] },
      { type: 'list', ordered: false, items: ['ثالث'] },
    ])
  })

  it('groups numbered lines into an ordered list and splits on type change', () => {
    const blocks = parseArticleLines(['1. أول', '2) ثاني', '- نقطة'])
    expect(blocks).toEqual([
      { type: 'list', ordered: true, items: ['أول', 'ثاني'] },
      { type: 'list', ordered: false, items: ['نقطة'] },
    ])
  })

  it('merges consecutive quote lines into one quotation', () => {
    const blocks = parseArticleLines(['> سطر أول', '>سطر ثانٍ', '', 'نص عادي'])
    expect(blocks).toEqual([
      { type: 'quote', text: 'سطر أول\nسطر ثانٍ' },
      { type: 'paragraph', text: 'نص عادي' },
    ])
  })

  it('keeps prose without markers as paragraphs and drops blank lines', () => {
    expect(parseArticleLines(['فقرة', '', 'فقرة أخرى'])).toEqual([
      { type: 'paragraph', text: 'فقرة' },
      { type: 'paragraph', text: 'فقرة أخرى' },
    ])
  })

  it('does not treat unmarked dashes or numbers as lists', () => {
    expect(parseArticleLines(['-بدون مسافة'])[0]).toEqual({
      type: 'paragraph',
      text: '-بدون مسافة',
    })
    expect(parseArticleLines(['2026. عام جديد'])[0]).toEqual({
      type: 'paragraph',
      text: '2026. عام جديد',
    })
  })

  it('keeps embeds ahead of block markers', () => {
    const embed = parseEmbedUrl('https://youtu.be/dQw4w9WgXcQ')!
    const blocks = parseArticleLines(['- بند', serializeEmbedLine(embed), '- بند آخر'])
    expect(blocks.map((block) => block.type)).toEqual(['list', 'embed', 'list'])
  })
})

describe('splitTextLinks', () => {
  it('returns plain text untouched', () => {
    expect(splitTextLinks('لا يوجد رابط هنا')).toEqual([
      { type: 'text', value: 'لا يوجد رابط هنا' },
    ])
  })

  it('links a bare URL and keeps surrounding text', () => {
    expect(splitTextLinks('زر https://example.com/article للمزيد')).toEqual([
      { type: 'text', value: 'زر ' },
      { type: 'link', value: 'https://example.com/article' },
      { type: 'text', value: ' للمزيد' },
    ])
  })

  it('strips trailing punctuation from the link', () => {
    expect(splitTextLinks('انظر https://example.com/a.')).toEqual([
      { type: 'text', value: 'انظر ' },
      { type: 'link', value: 'https://example.com/a' },
      { type: 'text', value: '.' },
    ])
  })

  it('ignores a URL glued to a word and non-http protocols', () => {
    expect(splitTextLinks('abchttps://example.com')).toEqual([
      { type: 'text', value: 'abchttps://example.com' },
    ])
    expect(splitTextLinks('javascript:alert(1)')).toEqual([
      { type: 'text', value: 'javascript:alert(1)' },
    ])
  })
})

describe('splitTextLinks on serialized content', () => {
  it('leaves JSON marker text untouched', () => {
    const marker = '{"type":"embed","url":"http://youtu.be/abc"}'
    expect(splitTextLinks(marker)).toEqual([{ type: 'text', value: marker }])
  })
})
