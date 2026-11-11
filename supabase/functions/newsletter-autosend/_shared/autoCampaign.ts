// Pure article -> campaign-content builder for the newsletter-autosend Edge
// Function. No Deno, no npm imports, no side effects. Safe to import in
// vitest tests.
//
// Arabic-only by decision: the newsletter is composed from the article's
// Arabic translation. A missing/invalid title, slug, or content is never
// fabricated — the builder returns a machine-readable skip reason and the
// dispatcher marks the queue row 'skipped' (terminal).

export const SUBJECT_PREFIX = 'جديد على Tech Vision DZ: '
export const SUBJECT_MAX_LENGTH = 200
export const SNIPPET_MAX_LENGTH = 240
export const CTA_LABEL = 'اقرأ المقال كاملاً'

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Mirror of generate-og.mjs's isHttpUrl, restricted to https: images in email
// clients are blocked or mixed-content-warned over plain http, and the
// Supabase public storage URL is always https.
export function isHttpsUrl(value: string | null | undefined): boolean {
  if (typeof value !== 'string') return false
  return /^https:\/\/[^\s]+$/i.test(value.trim())
}

// Minimal tag stripper for turning rich-text bodies into a plain excerpt. It
// is deliberately conservative: it never executes or decodes anything and the
// result is HTML-escaped before it is placed back into the email.
export function stripHtmlTags(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function truncate(value: string, max: number): string {
  if (max <= 0) return ''
  return value.length <= max ? value : value.slice(0, max - 1) + '\u2026'
}

export interface ArticleCampaignInput {
  title: string | null | undefined
  excerpt: string | null | undefined
  body: string | null | undefined
  slug: string | null | undefined
  siteUrl: string
  coverImageUrl?: string | null
}

export type ArticleCampaignResult =
  | {
      ok: true
      subject: string
      htmlContent: string
      textContent: string
      articleUrl: string
    }
  | { ok: false; reason: string }

// Builds the campaign subject, HTML body, and plain-text body for one article.
// The article URL is built from the configured site origin and the *encoded*
// slug, so an unusual-but-valid slug can never break out of the href.
export function buildArticleCampaign(
  input: ArticleCampaignInput,
): ArticleCampaignResult {
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (title.length === 0) return { ok: false, reason: 'missing_title' }

  const slug = typeof input.slug === 'string' ? input.slug.trim() : ''
  if (slug.length === 0) return { ok: false, reason: 'missing_slug' }

  const excerpt = typeof input.excerpt === 'string' ? input.excerpt.trim() : ''
  const bodyText = typeof input.body === 'string' ? stripHtmlTags(input.body) : ''
  const snippet = truncate(excerpt.length > 0 ? excerpt : bodyText, SNIPPET_MAX_LENGTH)
  if (snippet.length === 0) return { ok: false, reason: 'missing_content' }

  const siteUrl = input.siteUrl.replace(/\/+$/, '')
  const articleUrl = `${siteUrl}/article/${encodeURIComponent(slug)}`
  const subject = truncate(`${SUBJECT_PREFIX}${title}`, SUBJECT_MAX_LENGTH)
  const cover = isHttpsUrl(input.coverImageUrl) ? input.coverImageUrl!.trim() : null

  const parts: string[] = [
    `<h1 style="margin:0 0 16px;font-size:22px;line-height:1.4;color:#1a1d23;">${escapeHtml(
      title,
    )}</h1>`,
  ]

  if (cover) {
    parts.push(
      `<img src="${escapeHtml(cover)}" alt="${escapeHtml(
        title,
      )}" style="display:block;width:100%;max-width:100%;height:auto;border-radius:8px;margin:0 0 16px;" />`,
    )
  }

  parts.push(
    `<p style="margin:0 0 20px;font-size:16px;line-height:1.7;color:#2c2e33;">${escapeHtml(
      snippet,
    )}</p>`,
  )
  parts.push(
    `<p style="margin:0;text-align:center;"><a href="${escapeHtml(
      articleUrl,
    )}" style="display:inline-block;background-color:#0066cc;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:6px;">${escapeHtml(
      CTA_LABEL,
    )}</a></p>`,
  )

  const textContent = [title, '', snippet, '', articleUrl].join('\n')

  return {
    ok: true,
    subject,
    htmlContent: parts.join('\n'),
    textContent,
    articleUrl,
  }
}
