import { describe, expect, it } from 'vitest'
import {
  addEmbedLineToBody,
  listEmbedLines,
  removeEmbedLineFromBody,
  replaceEmbedLineInBody,
  splitBodyLines,
} from '../lib/embeds/body'
import { parseEmbedUrl, serializeEmbedLine } from '../lib/embeds/parse'

function markerFor(input: string): string {
  const embed = parseEmbedUrl(input)
  if (!embed) {
    throw new Error(`Expected valid embed URL: ${input}`)
  }
  return serializeEmbedLine(embed)
}

const YT_MARKER = markerFor('https://youtu.be/dQw4w9WgXcQ')
const TT_MARKER = markerFor(
  'https://www.tiktok.com/@techvisiondz/video/7123456789012345678',
)

describe('splitBodyLines', () => {
  it('splits paragraphs on blank lines and trims', () => {
    expect(splitBodyLines('  أولى \n\n ثانية\n\n\n ثالثة ')).toEqual([
      'أولى',
      'ثانية',
      'ثالثة',
    ])
  })

  it('returns an empty array for an empty body', () => {
    expect(splitBodyLines('')).toEqual([])
  })
})

describe('addEmbedLineToBody', () => {
  it('appends the marker as its own paragraph', () => {
    const next = addEmbedLineToBody('فقرة أولى\n\nفقرة ثانية', YT_MARKER)
    expect(splitBodyLines(next)).toEqual(['فقرة أولى', 'فقرة ثانية', YT_MARKER])
  })

  it('appends to an empty body', () => {
    expect(splitBodyLines(addEmbedLineToBody('', YT_MARKER))).toEqual([YT_MARKER])
  })
})

describe('removeEmbedLineFromBody', () => {
  it('removes exactly the matching marker and keeps surrounding text', () => {
    const body = `فقرة أولى\n\n${TT_MARKER}\n\nفقرة أخيرة`
    const next = removeEmbedLineFromBody(body, TT_MARKER)
    expect(splitBodyLines(next)).toEqual(['فقرة أولى', 'فقرة أخيرة'])
  })
})

describe('replaceEmbedLineInBody', () => {
  it('swaps one marker for another in place', () => {
    const body = `فقرة أولى\n\n${YT_MARKER}\n\nفقرة أخيرة`
    const next = replaceEmbedLineInBody(body, YT_MARKER, TT_MARKER)
    expect(splitBodyLines(next)).toEqual(['فقرة أولى', TT_MARKER, 'فقرة أخيرة'])
  })
})

describe('listEmbedLines', () => {
  it('detects every valid marker in the body', () => {
    const body = `فقرة أولى\n\n${YT_MARKER}\n\nفقرة ثانية\n\n${TT_MARKER}`
    const embeds = listEmbedLines(body)
    expect(embeds).toHaveLength(2)
    expect(embeds[0].embed.platform).toBe('youtube')
    expect(embeds[1].embed.platform).toBe('tiktok')
  })

  it('ignores plain paragraphs and invalid-looking markers', () => {
    const body = 'فقرة عادية\n\n{"type":"embed","platform":"youtube","url":"http://youtu.be/dQw4w9WgXcQ","embedId":"dQw4w9WgXcQ"}'
    expect(listEmbedLines(body)).toHaveLength(0)
  })

  it('returns an empty list for an empty body', () => {
    expect(listEmbedLines('')).toEqual([])
  })
})