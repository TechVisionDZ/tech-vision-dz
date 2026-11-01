// Sensible slug generation for the article editor.
//
// Arabic (the primary language) and Russian are transliterated to a Latin,
// URL-safe slug so that slugs remain readable and unique-in-language, matching
// the existing Latin slugs used by the public site. Accented Latin is
// normalized too. Use only as an aid: the admin can always edit the slug
// manually, and the database enforces unique (language_code, slug).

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

// Russian Cyrillic -> Latin transliteration. Slugs must never contain Cyrillic
// (the public URL policy used by the AI pipeline and the DB slug checks).
const CYRILLIC_TO_LATIN: Record<string, string> = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd',
  'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i',
  'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
  'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
  'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch',
  'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '',
  'э': 'e', 'ю': 'yu', 'я': 'ya',
}

export function slugify(value: string): string {
  // Transliterate Cyrillic before NFKD: NFKD decomposes 'й' into 'и' + breve
  // and 'ё' into 'е' + diaeresis, which would otherwise lose the 'y' sound.
  const transliterated = value.replace(/[а-яё]/gi, (ch) => {
    const lower = ch.toLowerCase()
    return CYRILLIC_TO_LATIN[lower] ?? ch
  })
  const normalized = transliterated
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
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
