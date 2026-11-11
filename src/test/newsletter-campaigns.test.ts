import { describe, expect, it } from 'vitest'
import {
  canCampaignBeSent,
  canCampaignBeTested,
  classifyProviderResponse,
  collectPagedUniqueValues,
  deliveryIdempotencyKey,
  pendingRecipients,
  resolveCampaignBatchOutcome,
} from '../../supabase/functions/send-newsletter/_shared/validation'

import sendNewsletterIndexSource from '../../supabase/functions/send-newsletter/index.ts?raw'

// ---------------------------------------------------------------------------
// Phase 2 newsletter campaigns — pure unit tests + source contract checks.
//
// The Edge Function campaign logic is kept as pure helpers (no Deno/npm
// imports) so idempotency, duplicate-send gating and retry targeting are
// exercised in the same vitest suite as the rest of the app, and the
// server-side security contract is pinned against the function source.
// ---------------------------------------------------------------------------

describe('canCampaignBeSent (final-send gate)', () => {
  it('accepts a draft (first send) and a failed campaign (retry)', () => {
    expect(canCampaignBeSent('draft')).toBe(true)
    expect(canCampaignBeSent('failed')).toBe(true)
  })

  it('rejects a campaign already sending or already sent (no duplicates)', () => {
    expect(canCampaignBeSent('sending')).toBe(false)
    expect(canCampaignBeSent('sent')).toBe(false)
  })

  it('rejects missing or unknown state defensively', () => {
    expect(canCampaignBeSent(null)).toBe(false)
    expect(canCampaignBeSent(undefined)).toBe(false)
    expect(canCampaignBeSent('')).toBe(false)
    expect(canCampaignBeSent('archived')).toBe(false)
  })
})

describe('canCampaignBeTested (test-send gate)', () => {
  it('allows a test only for a draft — a test never touches a live campaign', () => {
    expect(canCampaignBeTested('draft')).toBe(true)
    expect(canCampaignBeTested('sending')).toBe(false)
    expect(canCampaignBeTested('sent')).toBe(false)
    expect(canCampaignBeTested('failed')).toBe(false)
    expect(canCampaignBeTested(null)).toBe(false)
  })
})

describe('pendingRecipients (idempotent retry targeting)', () => {
  const eligible = [
    { id: 'a', email: 'a@example.com' },
    { id: 'b', email: 'b@example.com' },
    { id: 'c', email: 'c@example.com' },
  ]

  it('excludes recipients who already have a sent delivery row', () => {
    const pending = pendingRecipients(eligible, new Set(['a', 'c']))
    expect(pending.map((r) => r.id)).toEqual(['b'])
  })

  it('returns everything when nothing was sent before', () => {
    expect(pendingRecipients(eligible, new Set()).map((r) => r.id)).toEqual([
      'a',
      'b',
      'c',
    ])
  })

  it('returns an empty list when nobody is left to retry', () => {
    expect(pendingRecipients(eligible, new Set(['a', 'b', 'c']))).toEqual([])
  })

  it('handles an empty eligible list', () => {
    expect(pendingRecipients([], new Set(['a']))).toEqual([])
  })
})

describe('newsletter batch result contract', () => {
  it('returns a successful sent result when all recipients succeed', () => {
    expect(
      resolveCampaignBatchOutcome({
        failedInBatch: 0,
        ambiguousInBatch: 0,
        untriedRemaining: 0,
      }),
    ).toEqual({ status: 'sent', ok: true, httpStatus: 200 })
  })

  it('returns a failed non-2xx result when some recipients fail in the final batch', () => {
    expect(
      resolveCampaignBatchOutcome({
        failedInBatch: 2,
        ambiguousInBatch: 0,
        untriedRemaining: 0,
      }),
    ).toEqual({ status: 'failed', ok: false, httpStatus: 502 })
  })

  it('returns a failed non-2xx result when every recipient fails', () => {
    expect(
      resolveCampaignBatchOutcome({
        failedInBatch: 3,
        ambiguousInBatch: 0,
        untriedRemaining: 0,
      }),
    ).toEqual({ status: 'failed', ok: false, httpStatus: 502 })
  })

  it('keeps remaining recipients distinct from failures', () => {
    expect(
      resolveCampaignBatchOutcome({
        failedInBatch: 0,
        ambiguousInBatch: 0,
        untriedRemaining: 4,
      }),
    ).toEqual({ status: 'partial', ok: true, httpStatus: 200 })
  })

  it('classifies provider rejections separately from ambiguous outcomes', () => {
    expect(classifyProviderResponse(200)).toBe('sent')
    expect(classifyProviderResponse(400)).toBe('failed')
    expect(classifyProviderResponse(503)).toBe('ambiguous')
    expect(classifyProviderResponse(408)).toBe('ambiguous')
    expect(classifyProviderResponse(null)).toBe('ambiguous')
  })
})

describe('newsletter retry idempotency', () => {
  it('retries failed and uncertain recipients while excluding confirmed successes', () => {
    const recipients = [
      { id: 'sent', email: 'sent@example.com' },
      { id: 'failed', email: 'failed@example.com' },
      { id: 'uncertain', email: 'uncertain@example.com' },
    ]
    expect(
      pendingRecipients(recipients, new Set(['sent'])).map(({ id }) => id),
    ).toEqual(['failed', 'uncertain'])
  })

  it('keeps a campaign recipient idempotency key stable across new log rows', () => {
    expect(
      deliveryIdempotencyKey('campaign-1', 'subscriber-1', false, 'log-first'),
    ).toBe(
      deliveryIdempotencyKey('campaign-1', 'subscriber-1', false, 'log-retry'),
    )
    expect(
      deliveryIdempotencyKey('campaign-1', 'subscriber-1', false, 'log-first'),
    ).not.toBe(
      deliveryIdempotencyKey('campaign-1', 'subscriber-2', false, 'log-retry'),
    )
    expect(
      deliveryIdempotencyKey('campaign-1', 'subscriber-1', true, 'log-test'),
    ).not.toBe(
      deliveryIdempotencyKey('campaign-1', 'subscriber-1', false, 'log-live'),
    )
  })

  it('loads complete sent history across pages and deduplicates log rows', async () => {
    const history = [
      { id: 'log-1', subscriber_id: 'subscriber-a' },
      { id: 'log-2', subscriber_id: 'subscriber-a' },
      { id: 'log-3', subscriber_id: 'subscriber-b' },
    ]
    const offsets: number[] = []
    const sentIds = await collectPagedUniqueValues(
      async (offset, pageSize) => {
        offsets.push(offset)
        return {
          rows: history.slice(offset, offset + pageSize),
          totalCount: history.length,
        }
      },
      (row) => row.subscriber_id,
      2,
    )
    expect(sentIds).toEqual(new Set(['subscriber-a', 'subscriber-b']))
    expect(offsets).toEqual([0, 2])
  })
})

describe('send-newsletter campaign source contract', () => {
  function getNoPendingRecipientsBranch() {
    const start = sendNewsletterIndexSource.indexOf(
      'if (pending.length === 0) {',
    )
    const end = sendNewsletterIndexSource.indexOf(
      'recipients = pending.slice(0, MAX_RECIPIENTS)',
      start,
    )
    expect(start).toBeGreaterThanOrEqual(0)
    expect(end).toBeGreaterThan(start)
    return sendNewsletterIndexSource.slice(start, end).replace(/\r\n/g, '\n')
  }

  it('verifies an admin session JWT server-side (webhook secret never reaches the browser)', () => {
    expect(sendNewsletterIndexSource).toContain('getUserIdFromToken(supabase, match[1])')
    expect(sendNewsletterIndexSource).toContain('isAdminUser(supabase, userId)')
    expect(sendNewsletterIndexSource).toContain(
      'Missing credentials: webhook secret or admin session token required.',
    )
  })

  it('loads campaign content from the row, never the request body', () => {
    expect(sendNewsletterIndexSource).toContain('sendHtml = campaign.html_content')
    expect(sendNewsletterIndexSource).toContain(
      ".eq('id', campaignId!)",
    )
  })

  it('claims drafts/partial/failed/stale-sending atomically and rejects duplicates with 409', () => {
    // Migration 0072 owns the atomic claim; the function must call it and must
    // keep the duplicate-send 409.
    expect(sendNewsletterIndexSource).toContain("'claim_newsletter_campaign'")
    expect(sendNewsletterIndexSource).toContain('p_max_attempts: MAX_SEND_ATTEMPTS')
    expect(sendNewsletterIndexSource).toContain(
      'This campaign is already sending or has been sent.',
    )
  })

  it('sends larger lists in safe batches instead of refusing them', () => {
    expect(sendNewsletterIndexSource).toContain('MAX_TOTAL_RECIPIENTS')
    expect(sendNewsletterIndexSource).toContain('remaining: remainingRecipients')
    expect(sendNewsletterIndexSource).toContain("code: 'recipient_limit_exceeded'")
    expect(sendNewsletterIndexSource).not.toContain("select('*', { count: 'exact', head: true })")
  })

  it('uses non-2xx responses for delivery failures and keeps counts in the body', () => {
    expect(sendNewsletterIndexSource).toContain('}, outcome.httpStatus)')
    expect(sendNewsletterIndexSource).toContain('uncertain: ambiguousCount')
    expect(sendNewsletterIndexSource).toContain('remaining: remainingRecipients')
  })

  it('paginates sent history and uses a stable campaign-recipient provider key', () => {
    expect(sendNewsletterIndexSource).toContain(".range(offset, offset + pageSize - 1)")
    expect(sendNewsletterIndexSource).toContain("deliveryIdempotencyKey(")
    expect(sendNewsletterIndexSource).toContain(".eq('is_test', false)")
  })

  it('checks the no-pending campaign update result before returning success', () => {
    const branch = getNoPendingRecipientsBranch()
    expect(branch).toContain('const { error: completionError } = await supabase')
    expect(branch).toContain('if (completionError)')
    expect(branch.indexOf('if (completionError)')).toBeLessThan(
      branch.indexOf('return json({'),
    )
  })

  it('returns a safe non-2xx response when the no-pending update fails', () => {
    const branch = getNoPendingRecipientsBranch()
    const failurePath = branch.match(
      /if \(completionError\) \{([\s\S]*?)\n {8}\}/,
    )?.[1]
    expect(failurePath).toBeDefined()
    expect(failurePath).toContain("error: 'Failed to complete the campaign.'")
    expect(failurePath).toContain('},\n            500,')
    expect(failurePath).not.toContain('completionError.message')
    expect(failurePath).not.toContain('status: \'sent\'')
  })

  it('does not return HTTP 200 or status sent from the failed-update branch', () => {
    const branch = getNoPendingRecipientsBranch()
    const failurePath = branch.match(
      /if \(completionError\) \{([\s\S]*?)\n {8}\}/,
    )?.[1]
    expect(failurePath).toBeDefined()
    expect(failurePath).toContain('500')
    expect(failurePath).not.toContain('ok: true')
    expect(failurePath).not.toContain("status: 'sent'")
  })

  it('preserves the successful no-pending response contract after the update', () => {
    const branch = getNoPendingRecipientsBranch()
    const successResponse = branch.slice(branch.lastIndexOf('return json({'))
    expect(successResponse).toContain('ok: true')
    expect(successResponse).toContain('campaign_id: campaignId')
    expect(successResponse).toContain('recipients: 0')
    expect(successResponse).toContain('sent: 0')
    expect(successResponse).toContain('failed: 0')
    expect(successResponse).toContain('failures: []')
    expect(successResponse).toContain('test_override: false')
    expect(successResponse).toContain('remaining: 0')
    expect(successResponse).toContain("status: 'sent'")
  })

  it('rejects test sends for non-draft campaigns', () => {
    expect(sendNewsletterIndexSource).toContain(
      'Cannot send a test for a campaign that is not a draft.',
    )
  })

  it('requires campaign_id outside the legacy test override', () => {
    expect(sendNewsletterIndexSource).toContain(
      'campaign_id is required unless a test_email override is supplied.',
    )
  })

  it('tags test deliveries and writes final-send outcomes + audit', () => {
    expect(sendNewsletterIndexSource).toContain('is_test: isTestMode')
    expect(sendNewsletterIndexSource).toContain('action: \'newsletter_campaign_send\'')
    // A mid-loop failure releases the claim lease and returns the campaign to
    // a retryable state (a first-send draft stays editable; anything else is
    // 'failed' so it can be retried within the attempt cap).
    expect(sendNewsletterIndexSource).toContain("status: campaignStatus === 'draft' ? 'draft' : 'failed'")
  })
})