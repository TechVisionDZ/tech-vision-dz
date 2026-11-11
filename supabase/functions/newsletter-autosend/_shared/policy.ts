// Pure policy helpers for the newsletter-autosend Edge Function — no Deno, no
// npm imports, no side effects. Safe to import in vitest tests.

import { timingSafeEqualString } from './secrets.ts'

// ---------------------------------------------------------------------------
// Kill switch
//
// Automatic sending is OFF by default. The dispatcher does no database work at
// all unless NEWSLETTER_AUTOSEND_ENABLED is exactly the string "true" (case-
// insensitive, surrounding whitespace ignored). Any other value — including an
// empty value or a typo — leaves automation disabled.
// ---------------------------------------------------------------------------

export function isAutosendEnabled(raw: string | null | undefined): boolean {
  return (raw ?? '').trim().toLowerCase() === 'true'
}

// ---------------------------------------------------------------------------
// Dedicated webhook secret
//
// The dispatcher authenticates its scheduler with
// NEWSLETTER_AUTOSEND_WEBHOOK_SECRET — a secret distinct from the sender's
// NEWSLETTER_WEBHOOK_SECRET, so a leaked scheduler credential cannot be used
// to send arbitrary campaigns through send-newsletter directly. Comparison is
// fail-closed: an unset server secret rejects every caller. The comparison is
// constant-time (see _shared/secrets.ts) so response timing cannot reveal how
// much of a guessed secret was correct.
// ---------------------------------------------------------------------------

export function isValidWebhookSecret(
  headerSecret: string | null,
  configuredSecret: string,
): boolean {
  return timingSafeEqualString(headerSecret, configuredSecret)
}

// ---------------------------------------------------------------------------
// Per-run dispatch limit
//
// Bounds how many queue rows one invocation touches. Non-numeric or
// out-of-range values fall back to the default; the value is hard-capped so a
// misconfiguration can never make one run unbounded.
// ---------------------------------------------------------------------------

export const AUTOSEND_DEFAULT_MAX_PER_RUN = 5
export const AUTOSEND_MAX_PER_RUN_HARD_CAP = 20

// Upper bound on sender invocations per campaign per run. The sender sends one
// batch per call (≤100 recipients), so this caps a single run at 50 × 100 =
// 5000 recipients; larger lists finish across later runs via the 'partial'
// continuation state. Bounds total runtime of one run.
export const AUTOSEND_MAX_BATCH_CALLS_PER_RUN = 50

const POSITIVE_INT_RE = /^[1-9]\d*$/

export function parseAutosendMaxPerRun(raw: string | null | undefined): number {
  if (raw == null) return AUTOSEND_DEFAULT_MAX_PER_RUN
  const trimmed = raw.trim()
  if (!POSITIVE_INT_RE.test(trimmed)) return AUTOSEND_DEFAULT_MAX_PER_RUN
  const n = Number(trimmed)
  if (!Number.isSafeInteger(n)) return AUTOSEND_DEFAULT_MAX_PER_RUN
  return Math.min(n, AUTOSEND_MAX_PER_RUN_HARD_CAP)
}

// ---------------------------------------------------------------------------
// Site URL — fail closed (same rules as the sender's resolveSiteUrl)
//
// Auto-campaign links are built from this value, so it must be explicitly
// configured. A missing/blank value or a non-http(s) scheme resolves to null
// and the dispatcher refuses to run; nothing is ever sent against a localhost
// or scriptable fallback URL.
// ---------------------------------------------------------------------------

export function resolveAutosendSiteUrl(raw: string | null | undefined): string | null {
  if (raw == null) return null
  const url = raw.trim()
  if (url.length === 0) return null
  const normalized = url.replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(normalized)) return null
  return normalized
}

// ---------------------------------------------------------------------------
// Strict Sender Response Contract & Validation
//
// The dispatcher loops while the sender reports remaining work. A valid
// sender response MUST contain valid non-negative integer counts for
// recipients, sent, failed, uncertain, and remaining. Invalid or missing
// fields are rejected rather than silently converted to zero.
// ---------------------------------------------------------------------------

export interface SenderResponseValidation {
  valid: boolean
  httpStatus: number
  ok: boolean
  status: string | null
  recipients: number
  sent: number
  failed: number
  uncertain: number
  remaining: number
  error?: string
  code?: string
  isRecipientLimitExceeded: boolean
  reason?: string
}

export function parseSenderResponse(
  httpStatus: number,
  body: unknown,
): SenderResponseValidation {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return {
      valid: false,
      httpStatus,
      ok: false,
      status: null,
      recipients: 0,
      sent: 0,
      failed: 0,
      uncertain: 0,
      remaining: -1,
      error: `Invalid JSON or non-object response body from sender (HTTP ${httpStatus}).`,
      reason: 'invalid_json',
      isRecipientLimitExceeded: false,
    }
  }

  const raw = body as Record<string, unknown>
  const errText = typeof raw.error === 'string' ? raw.error : undefined
  const errCode = typeof raw.code === 'string' ? raw.code : undefined

  if (httpStatus === 413 || errCode === 'recipient_limit_exceeded') {
    return {
      valid: true,
      httpStatus,
      ok: false,
      status: null,
      recipients: 0,
      sent: 0,
      failed: 0,
      uncertain: 0,
      remaining: -1,
      error: errText ?? 'Recipient safety limit exceeded.',
      code: errCode ?? 'recipient_limit_exceeded',
      isRecipientLimitExceeded: true,
      reason: 'recipient_limit_exceeded',
    }
  }

  if (httpStatus !== 200 && httpStatus !== 502) {
    return {
      valid: false,
      httpStatus,
      ok: false,
      status: typeof raw.status === 'string' ? raw.status : null,
      recipients: 0,
      sent: 0,
      failed: 0,
      uncertain: 0,
      remaining: -1,
      error: errText ?? `Sender returned HTTP ${httpStatus}.`,
      reason: `http_${httpStatus}`,
      isRecipientLimitExceeded: false,
    }
  }

  const ok = raw.ok === true
  const status = typeof raw.status === 'string' ? raw.status : null

  const isNonNegativeInt = (val: unknown): val is number =>
    typeof val === 'number' && Number.isInteger(val) && val >= 0

  const recipientsValid = isNonNegativeInt(raw.recipients)
  const sentValid = isNonNegativeInt(raw.sent)
  const failedValid = isNonNegativeInt(raw.failed)
  const uncertainValid = isNonNegativeInt(raw.uncertain)
  const remainingValid = isNonNegativeInt(raw.remaining)

  if (!recipientsValid || !sentValid || !failedValid || !uncertainValid || !remainingValid) {
    return {
      valid: false,
      httpStatus,
      ok: false,
      status,
      recipients: 0,
      sent: 0,
      failed: 0,
      uncertain: 0,
      remaining: -1,
      error: 'Sender response contains missing, malformed, or negative numeric counts.',
      reason: 'malformed_counts',
      isRecipientLimitExceeded: false,
    }
  }

  const recipients = raw.recipients as number
  const sent = raw.sent as number
  const failed = raw.failed as number
  const uncertain = raw.uncertain as number
  const remaining = raw.remaining as number

  if (recipients !== sent + failed + uncertain) {
    return {
      valid: false,
      httpStatus,
      ok: false,
      status,
      recipients,
      sent,
      failed,
      uncertain,
      remaining,
      error: `Sender counts are inconsistent: recipients (${recipients}) != sent (${sent}) + failed (${failed}) + uncertain (${uncertain}).`,
      reason: 'inconsistent_counts',
      isRecipientLimitExceeded: false,
    }
  }

  return {
    valid: true,
    httpStatus,
    ok,
    status,
    recipients,
    sent,
    failed,
    uncertain,
    remaining,
    error: errText,
    isRecipientLimitExceeded: false,
  }
}

export function readRemaining(req: unknown): number {
  if (typeof req !== 'number' || !Number.isFinite(req) || req <= 0) return 0
  return Math.floor(req)
}

