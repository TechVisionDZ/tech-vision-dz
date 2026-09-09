// Text-oriented helpers that insert/remove validated embed marker lines in the
// per-language article body (article_translations.body). The body is plain text
// where blank lines separate paragraphs, so every embed marker lives on its own
// line. These helpers are used by the admin composer only.

import { parseEmbedLine } from './parse'
import type { ValidEmbed } from './types'

export function splitBodyLines(body: string): string[] {
  return (body ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

export interface EmbedLineItem {
  line: string
  embed: ValidEmbed
}

/** Detect every valid embed marker currently present in a body. */
export function listEmbedLines(body: string): EmbedLineItem[] {
  return splitBodyLines(body).flatMap((line) => {
    const embed = parseEmbedLine(line)
    return embed ? [{ line, embed }] : []
  })
}

/** Append a new embed marker as its own paragraph. */
export function addEmbedLineToBody(body: string, markerLine: string): string {
  return [...splitBodyLines(body), markerLine].join('\n\n')
}

/** Remove the exact marker line from the body. */
export function removeEmbedLineFromBody(
  body: string,
  markerLine: string,
): string {
  return splitBodyLines(body)
    .filter((line) => line !== markerLine)
    .join('\n\n')
}

/** Replace one embed marker with another (edit flow). */
export function replaceEmbedLineInBody(
  body: string,
  oldLine: string,
  newLine: string,
): string {
  return splitBodyLines(body)
    .map((line) => (line === oldLine ? newLine : line))
    .join('\n\n')
}