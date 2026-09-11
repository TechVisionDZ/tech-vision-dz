// Shared validation / hashing helpers.

interface SourceFields {
  title: string | null
  excerpt: string | null
  body: string | null
  slug: string | null
}

export async function sourceHash(source: SourceFields, articleId: string): Promise<string> {
  const payload = [
    source.title ?? '',
    source.slug ?? '',
    source.excerpt ?? '',
    source.body ?? '',
  ].join('|')

  const buffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(articleId + ':' + payload),
  )

  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value
  return value.slice(0, max - 3) + '...'
}