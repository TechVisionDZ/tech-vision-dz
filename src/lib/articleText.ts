// Splits plain article text into text/link segments so bare URLs written by
// editors become real links without any HTML being stored or injected.
export type TextSegment =
  | { type: 'text'; value: string }
  | { type: 'link'; value: string }

const URL_RE = /https?:\/\/[^\s<>"'`]+/gi
const TRAILING_PUNCTUATION = /[.,;:!?،؛»«”’)\]}]+$/

function isWordChar(char: string | undefined): boolean {
  return !!char && /[A-Za-z0-9_@-]/.test(char)
}

export function splitTextLinks(text: string): TextSegment[] {
  // Serialized content (e.g. a rejected embed marker replayed as text) is
  // shown verbatim, never turned into links.
  if (text.trimStart().startsWith('{')) {
    return text ? [{ type: 'text', value: text }] : []
  }

  const segments: TextSegment[] = []
  let lastIndex = 0

  for (const match of text.matchAll(URL_RE)) {
    const start = match.index ?? 0
    // Do not linkify a URL glued to a word ("abchttps://…").
    if (start > 0 && isWordChar(text[start - 1])) continue

    const rawUrl = match[0]
    const trailing = TRAILING_PUNCTUATION.exec(rawUrl)?.[0] ?? ''
    const url = trailing ? rawUrl.slice(0, -trailing.length) : rawUrl
    // "https://" alone or a bare protocol is not a usable link.
    if (!/^https?:\/\/[^\s/]+/i.test(url)) continue

    if (start > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, start) })
    }
    segments.push({ type: 'link', value: url })
    lastIndex = start + url.length
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) })
  }

  return segments
}
