// Translation provider abstraction. Real deployments use OpenAI today; the
// interface exists so another provider can be swapped in without touching the
// database, the trigger design or the function orchestration.

export interface TranslationText {
  title: string
  slug: string
  excerpt: string | null
  body: string | null
  seoTitle: string | null
  metaDescription: string | null
  keywords: string | null
}

export interface TranslationTarget {
  languageCode: string
  languageName: string
  /** Native label for the instruction text, e.g. "العربية الفصحى". */
  nativeName: string
  /** True for Modern Standard Arabic ('ar'); drives style/instruction. */
  isMsa: boolean
}

export interface TranslationResult {
  title: string
  slug: string
  excerpt: string | null
  body: string
  seoTitle: string | null
  metaDescription: string | null
  keywords: string | null
}

export interface TranslationProvider {
  readonly id: string
  translate(
    source: TranslationText,
    target: TranslationTarget,
    options: TranslateOptions,
  ): Promise<TranslationResult>
}

export interface TranslateOptions {
  model: string
  /** Hard per-call timeout; the request aborts when it elapses. */
  timeoutMs?: number
}

export interface OpenAiChatResponse {
  choices?: {
    message?: { content?: string }
  }[]
  error?: { message?: string }
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
  }
}

// OpenAI Chat Completions implementation over REST (no SDK dependency).
// Endpoint: POST https://api.openai.com/v1/chat/completions
// Model:   configurable (default gpt-4.1-mini via TRANSLATION_MODEL env).
// Output:  response_format json_object -> valid JSON { title, slug, excerpt,
//          body, seo_title, meta_description, keywords }.
//
// Source size guard: articles that exceed this character budget for the
// JSON payload are refused before an API call is made. Protects cost and
// model context length; oversized source bodies fail loudly instead of
// silently producing truncated output.
const MAX_SOURCE_CHARS = 50_000
export class OpenAITranslationProvider implements TranslationProvider {
  readonly id = 'openai'

  private readonly apiKey: string
  private readonly endpoint = 'https://api.openai.com/v1/chat/completions'

  constructor(options: { apiKey: string }) {
    this.apiKey = options.apiKey
  }

  async translate(
    source: TranslationText,
    target: TranslationTarget,
    options: TranslateOptions,
  ): Promise<TranslationResult> {
    const sourceChars =
      (source.title ?? '').length +
      (source.excerpt ?? '').length +
      (source.body ?? '').length
    if (sourceChars > MAX_SOURCE_CHARS) {
      throw new Error(
        `Source content too large for translation (${sourceChars} chars; max ${MAX_SOURCE_CHARS}).`,
      )
    }

    const { systemPrompt, userPrompt } = buildPrompts(source, target)

    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: options.model,
        temperature: 0.3,
        max_tokens: 4096,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal:
        typeof options.timeoutMs === 'number' && options.timeoutMs > 0
          ? AbortSignal.timeout(options.timeoutMs)
          : undefined,
    })

    if (!response.ok) {
      let detail = `OpenAI API error: HTTP ${response.status}`
      try {
        const body = (await response.json()) as { error?: { message?: string } }
        if (body.error?.message) detail = `OpenAI API error: ${body.error.message}`
      } catch {
        // ignore body parse failure; keep the HTTP status detail
      }
      throw new Error(detail)
    }

    const payload = (await response.json()) as OpenAiChatResponse
    if (payload.error?.message) {
      throw new Error(`OpenAI API error: ${payload.error.message}`)
    }

    const content = payload.choices?.[0]?.message?.content
    if (!content) {
      throw new Error('OpenAI returned no content.')
    }

    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(content) as Record<string, unknown>
    } catch {
      throw new Error('OpenAI returned invalid JSON; refusing to store.')
    }

    return normalizeResult(parsed, source)
  }
}

// ---- prompt building -------------------------------------------------------

function targetInstruction(target: TranslationTarget): string {
  if (target.isMsa) {
    return (
      'Target language: Modern Standard Arabic (MSA, العربية الفصحى). ' +
      'Use formal, natural, professional Modern Standard Arabic news prose. ' +
      'Do not use dialect, slang or Darija. Do not transliterate technical ' +
      'terms when a widely accepted MSA equivalent exists, but keep the ' +
      'English product/brand names exactly as written where they are proper ' +
      'nouns.'
    )
  }
  switch (target.languageCode) {
    case 'en':
      return 'Target language: English. Produce natural, professional technology-news English. When a neutral English term or the established brand name exists, prefer it.'
    case 'fr':
      return 'Target language: French. Produce natural, professional technology-news French. When a neutral French term or the established brand name exists, prefer it.'
    default: {
      const languageName =
        target.languageName?.trim() ||
        target.nativeName?.trim() ||
        target.languageCode
      return (
        `Target language: ${languageName}. Produce a natural, grammatically ` +
        'correct, professional translation in this language. Preserve the ' +
        'technical meaning accurately, use established technical terminology, ' +
        'and keep original company and product/brand names as written where ' +
        'appropriate.'
      )
    }
  }
}

export function buildPrompts(
  source: TranslationText,
  target: TranslationTarget,
): { systemPrompt: string; userPrompt: string } {
  const systemPrompt =
    'You are a professional translator for a technology news website serving ' +
    'Algeria. You translate articles from Algerian Darija into other languages.\n\n' +
    'RULES (never violate these):\n' +
    '- Preserve the meaning, tone and factual content exactly. Never invent facts, figures, quotes or sources.\n' +
    '- Preserve all technical specifications, product model numbers, versions, prices and proper names verbatim.\n' +
    '- Do NOT translate URLs. Do NOT translate or modify href/src attributes, e-mail addresses or handle names.\n' +
    '- Preserve all HTML markup, tags, attributes, order and structure of the body exactly; only translate the visible text between tags. Keep <img>, <figure>, <figcaption>, <iframe>, <a>, <strong>, <em>, lists and code samples intact — translate only visible text content.\n' +
    '- Preserve embedded media and images; never invent image captions.\n' +
    '- Keep the same reading length and paragraph structure as the source.\n' +
    '- Produce a SEO title (seo_title, up to 60 characters), a meta description (meta_description, up to 160 characters) and keywords derived from the content.\n' +
    '- The slug must be a URL-safe slug derived from the translated title: lowercase, digits and single hyphens only, no spaces, no punctuation, no Arabic-script characters for English/French (English and French slugs must use a Latin transliteration); for Modern Standard Arabic the slug may contain Arabic letters, digits and hyphens. Never reuse the source slug verbatim if it would break uniqueness in the target language.\n' +
    '- Respond ONLY with a single JSON object using exactly these keys: title, slug, excerpt, body, seo_title, meta_description, keywords. body is the full translated HTML body. excerpt may be a shorter version of the body lead; do not include HTML tags in excerpt, title, seo_title or meta_description. keywords is a comma-separated string.\n' +
    `- ${targetInstruction(target)}\n` +
    `- Source language: Algerian Darija (الدارجة الجزائرية).`

  const userPrompt =
    'Translate this article from Algerian Darija into ' +
    `${target.nativeName} (${target.languageCode.toUpperCase()}).\n\n` +
    'SOURCE ARTICLE (JSON):\n' +
    JSON.stringify(
      {
        title: source.title,
        slug: source.slug,
        excerpt: source.excerpt ?? '',
        body: source.body ?? '',
      },
      null,
      2,
    )

  return { systemPrompt, userPrompt }
}

// ---- result normalization --------------------------------------------------

const SLUG_RE = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u

function asText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > max) return null
  return trimmed
}

function normalizeResult(
  raw: Record<string, unknown>,
  source: TranslationText,
): TranslationResult {
  const title = asText(raw.title, 300)
  const slug = asText(raw.slug, 150)?.toLowerCase()
  const excerpt = asText(raw.excerpt, 1000)
  const body = typeof raw.body === 'string' ? raw.body.trim() : ''
  const seoTitle = asText(raw.seo_title, 80)
  const metaDescription = asText(raw.meta_description, 200)
  const keywords =
    typeof raw.keywords === 'string' ? raw.keywords.trim() || null : null

  if (!title) throw new Error('OpenAI result missing a valid title.')
  if (!slug || !SLUG_RE.test(slug)) {
    throw new Error(`OpenAI result has an invalid slug: ${String(raw.slug)}`)
  }
  if (body.length === 0) throw new Error('OpenAI result missing the body.')

  // Guard against an accidental source echo in the target.
  if (
    title.length < 5 ||
    !source.body ||
    body.length < Math.min(30, source.body.length / 2)
  ) {
    throw new Error('OpenAI result looks like an incomplete translation.')
  }

  // Prevent an exact duplicate slug of the source when the model echoes it.
  const finalSlug = slug === source.slug ? `${slug}-tr` : slug

  return {
    title,
    slug: finalSlug,
    excerpt,
    body,
    seoTitle,
    metaDescription,
    keywords,
  }
}

export function createProvider(env: Record<string, string | undefined>): TranslationProvider {
  const apiKey = env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured (function secret).')
  }
  return new OpenAITranslationProvider({ apiKey })
}