import { describe, expect, it } from 'vitest'
import {
  canCampaignBeSent,
  canCampaignBeTested,
  pendingRecipients,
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

describe('send-newsletter campaign source contract', () => {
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

  it('claims drafts and failed campaigns atomically and rejects duplicates with 409', () => {
    expect(sendNewsletterIndexSource).toContain(
      '.in(\'status\', [\'draft\', \'failed\'])',
    )
    expect(sendNewsletterIndexSource).toContain(".update({ status: 'sending' })")
    expect(sendNewsletterIndexSource).toContain(
      'This campaign is already sending or has been sent.',
    )
  })

  it('enforces the recipient cap loudly before sending anything', () => {
    expect(sendNewsletterIndexSource).toContain("select('*', { count: 'exact', head: true })")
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
    expect(sendNewsletterIndexSource).toContain("status: campaignStatus ?? 'failed'")
  })
})