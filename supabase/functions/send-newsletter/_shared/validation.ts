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
// On a retry, recipients with a confirmed 'sent' delivery row are excluded.
// Stable provider idempotency keys mitigate ambiguous retries, but neither a
// database log nor a remote email provider can guarantee exactly-once delivery.
// ---------------------------------------------------------------------------

export function pendingRecipients<T extends { id: string }>(
  eligible: T[],
  alreadySentIds: ReadonlySet<string>,
): T[] {
  return eligible.filter((recipient) => !alreadySentIds.has(recipient.id))
}

export interface EligibleSubscriberPage<T> {
  recipients: T[]
  exceededLimit: boolean
}

export interface PagedRows<T> {
  rows: T[]
  totalCount: number
}

export async function collectEligibleSubscribers<T>(
  fetchPage: (offset: number, pageSize: number) => Promise<PagedRows<T>>,
  isEligible: (row: T) => boolean,
  maxRecipients: number,
  pageSize: number,
): Promise<EligibleSubscriberPage<T>> {
  if (!Number.isSafeInteger(maxRecipients) || maxRecipients < 1) {
    throw new RangeError('maxRecipients must be a positive safe integer.')
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
    throw new RangeError('pageSize must be a positive safe integer.')
  }

  const recipients: T[] = []
  for (let offset = 0; ; ) {
    const { rows, totalCount } = await fetchPage(offset, pageSize)
    if (!Number.isSafeInteger(totalCount) || totalCount < 0) {
      throw new Error('Subscriber page count is unavailable.')
    }

    for (const row of rows) {
      if (!isEligible(row)) continue
      recipients.push(row)
      if (recipients.length > maxRecipients) {
        return {
          recipients: recipients.slice(0, maxRecipients),
          exceededLimit: true,
        }
      }
    }

    const nextOffset = offset + rows.length
    if (nextOffset >= totalCount) {
      return { recipients, exceededLimit: false }
    }
    if (rows.length === 0) {
      throw new Error('Subscriber pagination did not advance.')
    }
    offset = nextOffset
  }
}

export async function collectPagedUniqueValues<T>(
  fetchPage: (offset: number, pageSize: number) => Promise<PagedRows<T>>,
  getValue: (row: T) => string | null,
  pageSize: number,
): Promise<Set<string>> {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
    throw new RangeError('pageSize must be a positive safe integer.')
  }

  const values = new Set<string>()
  for (let offset = 0; ; ) {
    const { rows, totalCount } = await fetchPage(offset, pageSize)
    if (!Number.isSafeInteger(totalCount) || totalCount < 0) {
      throw new Error('Delivery history page count is unavailable.')
    }

    for (const row of rows) {
      const value = getValue(row)
      if (value !== null) values.add(value)
    }

    const nextOffset = offset + rows.length
    if (nextOffset >= totalCount) return values
    if (rows.length === 0) {
      throw new Error('Delivery history pagination did not advance.')
    }
    offset = nextOffset
  }
}

export function deliveryIdempotencyKey(
  campaignId: string | null,
  subscriberId: string,
  isTest: boolean,
  deliveryLogId: string,
): string {
  if (campaignId === null) return deliveryLogId
  return `newsletter-${campaignId}-${subscriberId}-${isTest ? 'test' : 'campaign'}`
}

export type ProviderDeliveryOutcome = 'sent' | 'failed' | 'ambiguous'

export function classifyProviderResponse(
  statusCode: number | null,
): ProviderDeliveryOutcome {
  if (statusCode === null) return 'ambiguous'
  if (statusCode >= 200 && statusCode < 300) return 'sent'
  if (statusCode === 408 || statusCode >= 500) return 'ambiguous'
  return 'failed'
}

export function resolveCampaignBatchOutcome(args: {
  failedInBatch: number
  ambiguousInBatch: number
  untriedRemaining: number
}): { status: 'sent' | 'failed' | 'partial'; ok: boolean; httpStatus: number } {
  const hasDeliveryErrors =
    args.failedInBatch > 0 || args.ambiguousInBatch > 0
  return {
    status:
      args.untriedRemaining > 0
        ? 'partial'
        : hasDeliveryErrors
          ? 'failed'
          : 'sent',
    ok: !hasDeliveryErrors,
    httpStatus: hasDeliveryErrors ? 502 : 200,
  }
}

// ---------------------------------------------------------------------------
// Total-recipient safety ceiling (batching)
//
// A list larger than one batch is now sent in safe batches (see
// MAX_RECIPIENTS, which is the per-batch size and is hard-capped at 100). This
// second, much larger value is only a runaway guard: past it the send is
// refused rather than silently truncated. Same fail-safe parsing rules as
// parseMaxRecipients.
// ---------------------------------------------------------------------------

export const DEFAULT_MAX_TOTAL_RECIPIENTS = 5000
export const MAX_TOTAL_RECIPIENTS_HARD_CAP = 20000

export function parseMaxTotalRecipients(raw: string | null | undefined): number {
  if (raw == null) return DEFAULT_MAX_TOTAL_RECIPIENTS
  const trimmed = raw.trim()
  if (!MAX_RECIPIENTS_RE.test(trimmed)) return DEFAULT_MAX_TOTAL_RECIPIENTS
  const n = Number(trimmed)
  if (!Number.isSafeInteger(n)) return DEFAULT_MAX_TOTAL_RECIPIENTS
  return Math.min(n, MAX_TOTAL_RECIPIENTS_HARD_CAP)
}

// ---------------------------------------------------------------------------
// Atomic send claim planning (batching + retry semantics)
//
// Mirrors public.claim_newsletter_campaign() (migration 0072), which is the
// actual atomic enforcement. Keeping the rules here as a pure function makes
// them unit-testable and lets the Edge Function reject obviously-unclaimable
// campaigns with a precise status/message before touching the database.
//
// The three attempt classes are intentionally distinct:
//   * draft  -> first attempt              (attempts becomes 1)
//   * failed -> failure retry              (attempts + 1, capped at 3)
//   * stale  -> interrupted-job recovery   (attempts + 1, capped at 3)
//   * partial-> batch continuation         (attempts unchanged, no cap)
// ---------------------------------------------------------------------------

export const MAX_SEND_ATTEMPTS = 3
export const MAX_BATCHES_HARD_CAP = 500
export const DEFAULT_STALE_CLAIM_MS = 15 * 60 * 1000

export interface CampaignClaimState {
  status: string | null | undefined
  attempts_count?: number | null
  batches_count?: number | null
  locked_at?: string | null
}

export interface CampaignClaimPlan {
  allowed: boolean
  reason?: string
  continuation: boolean
  recovery: boolean
  nextAttempts: number
  nextBatches: number
}

function toCount(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0
}

export function planCampaignClaim(
  state: CampaignClaimState,
  options: { nowMs?: number; staleMs?: number } = {},
): CampaignClaimPlan {
  const attempts = toCount(state.attempts_count)
  const batches = toCount(state.batches_count)
  const base = {
    allowed: false,
    continuation: false,
    recovery: false,
    nextAttempts: attempts,
    nextBatches: batches + 1,
  }

  if (batches >= MAX_BATCHES_HARD_CAP) {
    return { ...base, reason: 'batch limit reached' }
  }

  switch (state.status) {
    case 'draft':
      return { ...base, allowed: true, nextAttempts: 1 }
    case 'partial':
      return { ...base, allowed: true, continuation: true }
    case 'failed':
      if (attempts >= MAX_SEND_ATTEMPTS) {
        return { ...base, reason: 'attempt limit reached' }
      }
      return { ...base, allowed: true, nextAttempts: attempts + 1 }
    case 'sending': {
      if (attempts >= MAX_SEND_ATTEMPTS) {
        return { ...base, reason: 'attempt limit reached' }
      }
      const nowMs = options.nowMs ?? Date.now()
      const staleMs = options.staleMs ?? DEFAULT_STALE_CLAIM_MS
      const lockedMs = typeof state.locked_at === 'string' ? Date.parse(state.locked_at) : NaN
      if (Number.isFinite(lockedMs) && nowMs - lockedMs < staleMs) {
        return { ...base, reason: 'already sending' }
      }
      return { ...base, allowed: true, recovery: true, nextAttempts: attempts + 1 }
    }
    case 'sent':
      return { ...base, reason: 'already sent' }
    default:
      return { ...base, reason: 'unknown campaign status' }
  }
}

// Determines the campaign's resting status after one batch. 'partial' means
// more eligible recipients were never even attempted this pass and a
// continuation is required; 'failed' means every pending recipient was
// attempted but at least one failed, so a bounded failure retry is allowed.
export function nextCampaignStatus(args: {
  failedInBatch: number
  ambiguousInBatch?: number
  untriedRemaining: number
}): 'sent' | 'failed' | 'partial' {
  return resolveCampaignBatchOutcome({
    failedInBatch: args.failedInBatch,
    ambiguousInBatch: args.ambiguousInBatch ?? 0,
    untriedRemaining: args.untriedRemaining,
  }).status
}
