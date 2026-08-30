// Sensible slug generation for the article editor.
//
// Arabic (the primary language) is transliterated to a Latin, URL-safe slug so
// that slugs remain readable and unique-in-language, matching the existing
// Latin slugs used by the public site. Accented Latin is normalized too.
// Use only as an aid: the admin can always edit the slug manually, and the
// database enforces unique (language_code, slug).

const ARABIC_TO_LATIN: Record<string, string> = {
  'ا': 'a', 'أ': 'a', 'إ': 'a', 'آ': 'a',
  'ب': 'b', 'ت': 't', 'ث': 'th',
  'ج': 'j', 'ح': 'h', 'خ': 'kh',
  'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z',
  'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd',
  'ط': 't', 'ظ': 'dh', 'ع': 'a', 'غ': 'gh',
  'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l',
  'م': 'm', 'ن': 'n', 'ه': 'h',
  'و': 'w', 'ي': 'y', 'ة': 'a', 'ى': 'a',
  'ؤ': 'w', 'ئ': 'y', 'ء': '',
}

export function slugify(value: string): string {
  const normalized = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  let out = ''
  for (const ch of normalized) {
    if (ARABIC_TO_LATIN[ch]) {
      out += ARABIC_TO_LATIN[ch]
    } else if (/[a-zA-Z0-9]/.test(ch)) {
      out += ch
    } else {
      out += ' '
    }
  }
  return (
    out
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'article'
  )
}
