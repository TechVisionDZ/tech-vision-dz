// Pure validation helpers — no Deno, no npm imports, no side effects.
// Safe to import in vitest tests.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(value: string): boolean {
  const email = value.trim().toLowerCase()
  return (
    email.length > 0 &&
    email.length <= 254 &&
    EMAIL_RE.test(email)
  )
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

// ---------------------------------------------------------------------------
// Recipient cap — fail-safe.
//
// The number is used as Array.prototype.slice(0, n) upper bound, so a
// misconfigured (negative, NaN, fractional, ...) value could previously bypass
// the cap. Invalid input therefore falls back to the default, and the value is
// always hard-capped at MAX_RECIPIENTS_HARD_CAP.
// ---------------------------------------------------------------------------

export const MAX_RECIPIENTS_HARD_CAP = 100
export const DEFAULT_MAX_RECIPIENTS = 100

// Accepts only plain positive decimal integers, e.g. "50". Rejects anything
// else (empty, "-1", "0", "3.5", "abc", "NaN", "Infinity", hex, ...).
const MAX_RECIPIENTS_RE = /^[1-9]\d*$/

export function parseMaxRecipients(raw: string | null | undefined): number {
  if (raw == null) return DEFAULT_MAX_RECIPIENTS
  const trimmed = raw.trim()
  if (!MAX_RECIPIENTS_RE.test(trimmed)) return DEFAULT_MAX_RECIPIENTS
  const n = Number(trimmed)
  if (!Number.isSafeInteger(n)) return DEFAULT_MAX_RECIPIENTS
  return Math.min(n, MAX_RECIPIENTS_HARD_CAP)
}

// ---------------------------------------------------------------------------
// Newsletter site URL — fail closed.
//
// Unsubscribe links are built from this value, so it must be explicitly
// configured. A missing/blank value or a non-http(s) scheme resolves to null
// and the request is refused; nothing is ever sent against a localhost or
// scriptable fallback URL.
// ---------------------------------------------------------------------------

export function resolveSiteUrl(raw: string | null | undefined): string | null {
  if (raw == null) return null
  const url = raw.trim()
  if (url.length === 0) return null
  const normalized = url.replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(normalized)) return null
  return normalized
}

// ---------------------------------------------------------------------------
// Recipient eligibility
// ---------------------------------------------------------------------------

export interface SubscriberRow {
  id: string
  email: string
  is_active: boolean | null
  unsubscribed_at: string | null
  unsubscribe_token: string | null
}

export function isEligibleSubscriber(row: SubscriberRow): boolean {
  return (
    row.is_active === true &&
    row.unsubscribed_at == null &&
    typeof row.unsubscribe_token === 'string' &&
    row.unsubscribe_token.length > 0 &&
    isValidEmail(row.email)
  )
}

// ---------------------------------------------------------------------------
// Webhook secret
//
// The newsletter function requires the x-webhook-secret header to match the
// NEWSLETTER_WEBHOOK_SECRET function secret. The comparison is extracted here
// (pure, no Deno/npm imports) so the accept/reject semantics are unit-testable
// in the same suite as the rest of the app.
// ---------------------------------------------------------------------------

export function isValidWebhookSecret(
  headerSecret: string | null,
  configuredSecret: string,
): boolean {
  return (
    configuredSecret.length > 0 &&
    headerSecret !== null &&
    headerSecret === configuredSecret
  )
}

// ---------------------------------------------------------------------------
// Campaign send gates
//
// A final send may claim only a campaign that is still 'draft' (first send) or
// 'failed' (idempotent retry after a partial/complete failure). 'sending' and
// 'sent' are terminal for the caller — the duplicate-send guard depends on
// these checks before the atomic claim step.
// ---------------------------------------------------------------------------

export function canCampaignBeSent(status: string | null | undefined): boolean {
  return status === 'draft' || status === 'failed'
}

// A test send must never touch a live campaign: it requires a draft and leaves
// the campaign state and counts untouched.
export function canCampaignBeTested(status: string | null | undefined): boolean {
  return status === 'draft'
}

// ---------------------------------------------------------------------------
// Idempotent recipients
//
// On a retry, only recipients who do not already have a 'sent' delivery row
// for the campaign may be targeted again. Duplicate protection never
// double-sends an individual subscriber even if a previous run partially
// completed before failing.
// ---------------------------------------------------------------------------

export function pendingRecipients<T extends { id: string }>(
  eligible: T[],
  alreadySentIds: ReadonlySet<string>,
): T[] {
  return eligible.filter((recipient) => !alreadySentIds.has(recipient.id))
}
