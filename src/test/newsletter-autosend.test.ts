import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import {
  buildArticleCampaign,
  isHttpsUrl,
  SUBJECT_PREFIX,
  SUBJECT_MAX_LENGTH,
} from '../../supabase/functions/newsletter-autosend/_shared/autoCampaign'
import {
  isAutosendEnabled,
  isValidWebhookSecret,
  parseAutosendMaxPerRun,
  parseSenderResponse,
  readRemaining,
} from '../../supabase/functions/newsletter-autosend/_shared/policy'
import {
  MAX_SEND_ATTEMPTS,
  MAX_BATCHES_HARD_CAP,
  DEFAULT_MAX_TOTAL_RECIPIENTS,
  MAX_TOTAL_RECIPIENTS_HARD_CAP,
  nextCampaignStatus,
  parseMaxTotalRecipients,
  planCampaignClaim,
} from '../../supabase/functions/send-newsletter/_shared/validation'

function readFile(path: string): string {
  const here = dirname(fileURLToPath(import.meta.url))
  return readFileSync(resolve(here, '..', '..', path), 'utf8')
}

// ---------------------------------------------------------------------------
// autosend policy
// ---------------------------------------------------------------------------

describe('autosend policy', () => {
  it('auto-send disabled by default', () => {
    expect(isAutosendEnabled(undefined)).toBe(false)
    expect(isAutosendEnabled(null)).toBe(false)
    expect(isAutosendEnabled('')).toBe(false)
    expect(isAutosendEnabled('false')).toBe(false)
    expect(isAutosendEnabled('TRUE')).toBe(true)
    expect(isAutosendEnabled('  true  ')).toBe(true)
  })

  it('dedicated webhook secret semantics', () => {
    expect(isValidWebhookSecret('secret', 'secret')).toBe(true)
    expect(isValidWebhookSecret('s', 'secret')).toBe(false)
    expect(isValidWebhookSecret(null, 'secret')).toBe(false)
    expect(isValidWebhookSecret('secret', '')).toBe(false)
  })

  it('per-run cap parsing', () => {
    expect(parseAutosendMaxPerRun(undefined)).toBe(5)
    expect(parseAutosendMaxPerRun(null)).toBe(5)
    expect(parseAutosendMaxPerRun('')).toBe(5)
    expect(parseAutosendMaxPerRun('0')).toBe(5)
    expect(parseAutosendMaxPerRun('-1')).toBe(5)
    expect(parseAutosendMaxPerRun('3.5')).toBe(5)
    expect(parseAutosendMaxPerRun('50')).toBe(20)
    expect(parseAutosendMaxPerRun('10')).toBe(10)
  })

  it('readRemaining treats missing/invalid as 0', () => {
    expect(readRemaining(5)).toBe(5)
    expect(readRemaining(0)).toBe(0)
    expect(readRemaining(-1)).toBe(0)
    expect(readRemaining(undefined)).toBe(0)
    expect(readRemaining(null)).toBe(0)
    expect(readRemaining('3')).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// strict sender response contract & validation
// ---------------------------------------------------------------------------

describe('parseSenderResponse', () => {
  it('parses valid HTTP 200 complete send response', () => {
    const res = parseSenderResponse(200, {
      ok: true,
      campaign_id: 'c-1',
      recipients: 100,
      sent: 100,
      failed: 0,
      uncertain: 0,
      remaining: 0,
      status: 'sent',
    })
    expect(res.valid).toBe(true)
    expect(res.ok).toBe(true)
    expect(res.status).toBe('sent')
    expect(res.recipients).toBe(100)
    expect(res.sent).toBe(100)
    expect(res.failed).toBe(0)
    expect(res.uncertain).toBe(0)
    expect(res.remaining).toBe(0)
    expect(res.isRecipientLimitExceeded).toBe(false)
  })

  it('parses valid HTTP 200 partial batch response', () => {
    const res = parseSenderResponse(200, {
      ok: true,
      campaign_id: 'c-1',
      recipients: 100,
      sent: 100,
      failed: 0,
      uncertain: 0,
      remaining: 50,
      status: 'partial',
    })
    expect(res.valid).toBe(true)
    expect(res.ok).toBe(true)
    expect(res.status).toBe('partial')
    expect(res.remaining).toBe(50)
  })

  it('parses valid HTTP 502 partial batch response with failed recipients', () => {
    const res = parseSenderResponse(502, {
      ok: false,
      campaign_id: 'c-1',
      recipients: 100,
      sent: 98,
      failed: 2,
      uncertain: 0,
      remaining: 50,
      status: 'partial',
      error: 'One or more deliveries failed.',
    })
    expect(res.valid).toBe(true)
    expect(res.ok).toBe(false)
    expect(res.status).toBe('partial')
    expect(res.failed).toBe(2)
    expect(res.remaining).toBe(50)
  })

  it('parses HTTP 502 response with uncertain delivery outcomes', () => {
    const res = parseSenderResponse(502, {
      ok: false,
      campaign_id: 'c-1',
      recipients: 100,
      sent: 98,
      failed: 0,
      uncertain: 2,
      remaining: 50,
      status: 'partial',
    })
    expect(res.valid).toBe(true)
    expect(res.uncertain).toBe(2)
  })

  it('rejects missing or non-integer remaining field (never converts to 0)', () => {
    const missing = parseSenderResponse(200, {
      ok: true,
      recipients: 10,
      sent: 10,
      failed: 0,
      uncertain: 0,
      status: 'sent',
    })
    expect(missing.valid).toBe(false)
    expect(missing.reason).toBe('malformed_counts')

    const stringRemaining = parseSenderResponse(200, {
      ok: true,
      recipients: 10,
      sent: 10,
      failed: 0,
      uncertain: 0,
      remaining: '5',
      status: 'sent',
    })
    expect(stringRemaining.valid).toBe(false)
    expect(stringRemaining.reason).toBe('malformed_counts')
  })

  it('rejects negative, fractional, or non-numeric counts', () => {
    const negative = parseSenderResponse(200, {
      ok: true,
      recipients: 10,
      sent: 10,
      failed: 0,
      uncertain: 0,
      remaining: -5,
      status: 'partial',
    })
    expect(negative.valid).toBe(false)
    expect(negative.reason).toBe('malformed_counts')
  })

  it('rejects inconsistent recipient counts (sum mismatch)', () => {
    const mismatch = parseSenderResponse(200, {
      ok: true,
      recipients: 100,
      sent: 50,
      failed: 10,
      uncertain: 0,
      remaining: 0,
      status: 'sent',
    })
    expect(mismatch.valid).toBe(false)
    expect(mismatch.reason).toBe('inconsistent_counts')
  })

  it('parses HTTP 413 recipient limit exceeded response', () => {
    const res = parseSenderResponse(413, {
      ok: false,
      code: 'recipient_limit_exceeded',
      error: 'Cannot send: active subscribers exceed safety limit.',
    })
    expect(res.valid).toBe(true)
    expect(res.isRecipientLimitExceeded).toBe(true)
  })

  it('rejects HTTP 500 server error responses', () => {
    const res = parseSenderResponse(500, { error: 'Internal server error' })
    expect(res.valid).toBe(false)
    expect(res.reason).toBe('http_500')
  })

  it('rejects null, non-object, or array response bodies', () => {
    expect(parseSenderResponse(200, null).valid).toBe(false)
    expect(parseSenderResponse(200, 'text').valid).toBe(false)
    expect(parseSenderResponse(200, [1, 2, 3]).valid).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// autosend campaign builder
// ---------------------------------------------------------------------------

describe('buildArticleCampaign', () => {
  const base = {
    title: 'عنوان التجربة',
    excerpt: 'ملخص قصير للمقال.',
    body: '<p>محتوى غني يمكن تحويله.</p>',
    slug: 'test-article',
    siteUrl: 'https://techvisiondz.com',
  }

  it('adds subject prefix and respects max length', () => {
    const longTitle = 'ع'.repeat(250)
    const res = buildArticleCampaign({ ...base, title: longTitle })
    expect(res.ok).toBe(true)
    if (res.ok) {
      const expectedStart = SUBJECT_PREFIX
      expect(res.subject.startsWith(expectedStart)).toBe(true)
      expect(res.subject.length <= SUBJECT_MAX_LENGTH).toBe(true)
      expect(res.articleUrl).toBe('https://techvisiondz.com/article/test-article')
    }
  })

  it('uses excerpt when present, falls back to stripped body', () => {
    const resBody = buildArticleCampaign({ ...base, excerpt: '', body: '<p>فقرة أولى.</p> فقرة ثانية.' })
    expect(resBody.ok).toBe(true)
    if (resBody.ok) {
      expect(resBody.textContent).toContain('فقرة أولى')
    }

    const resExcerpt = buildArticleCampaign({ ...base, excerpt: 'ملخص مخصص', body: '<p>ثقيل</p>' })
    expect(resExcerpt.ok).toBe(true)
    if (resExcerpt.ok) {
      expect(resExcerpt.textContent).toContain('ملخص مخصص')
    }
  })

  it('skips when missing title, slug, or content', () => {
    expect(buildArticleCampaign({ ...base, title: '' }).ok).toBe(false)
    expect(buildArticleCampaign({ ...base, slug: '' }).ok).toBe(false)
    expect(buildArticleCampaign({ ...base, excerpt: '', body: '<script>' }).ok).toBe(false)
  })

  it('includes https cover image when valid; omits http/invalid', () => {
    const withHttps = buildArticleCampaign({
      ...base,
      coverImageUrl: 'https://cdn.example.com/cover.jpg',
    })
    expect(withHttps.ok).toBe(true)
    if (withHttps.ok) {
      expect(withHttps.htmlContent).toContain('cover.jpg')
    }

    const withHttp = buildArticleCampaign({
      ...base,
      coverImageUrl: 'http://cdn.example.com/cover.jpg',
    })
    expect(withHttp.ok).toBe(true)
    if (withHttp.ok) {
      expect(withHttp.htmlContent).not.toContain('http://cdn.example.com/cover.jpg')
    }

    const withJs = buildArticleCampaign({
      ...base,
      coverImageUrl: 'javascript:alert(1)',
    })
    expect(withJs.ok).toBe(true)
    if (withJs.ok) {
      expect(withJs.htmlContent).not.toContain('javascript')
    }
  })

  it('encodes slug in article URL', () => {
    const res = buildArticleCampaign({
      ...base,
      slug: 'مقال-تجربة',
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.articleUrl).toContain('%')
      expect(res.articleUrl.startsWith('https://techvisiondz.com/article/')).toBe(true)
    }
  })

  it('escapes HTML in title, snippet and CTA', () => {
    const res = buildArticleCampaign({
      ...base,
      title: '<b>عنوان</b>',
      excerpt: '<script>"x"</script>',
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.htmlContent).not.toContain('<b>')
      expect(res.htmlContent).toContain('&lt;b&gt;')
      expect(res.htmlContent).not.toContain('<script>')
    }
  })

  it('https-only guard rejects http and non-http schemes', () => {
    expect(isHttpsUrl('https://example.com/img.png')).toBe(true)
    expect(isHttpsUrl('http://example.com/img.png')).toBe(false)
    expect(isHttpsUrl('data:image/png;base64,...')).toBe(false)
    expect(isHttpsUrl(null)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// sender batching/retry helpers
// ---------------------------------------------------------------------------

describe('campaign claim planning', () => {
  it('draft -> first attempt', () => {
    const p = planCampaignClaim({ status: 'draft' })
    expect(p.allowed).toBe(true)
    expect(p.nextAttempts).toBe(1)
    expect(p.continuation).toBe(false)
  })

  it('partial -> continuation, attempts unchanged', () => {
    const p = planCampaignClaim({ status: 'partial', attempts_count: 2 })
    expect(p.allowed).toBe(true)
    expect(p.continuation).toBe(true)
    expect(p.nextAttempts).toBe(2)
  })

  it('failed -> retry bounded at 3', () => {
    const p1 = planCampaignClaim({ status: 'failed', attempts_count: 0 })
    expect(p1.allowed).toBe(true)
    expect(p1.nextAttempts).toBe(1)

    const p2 = planCampaignClaim({ status: 'failed', attempts_count: 2 })
    expect(p2.allowed).toBe(true)
    expect(p2.nextAttempts).toBe(3)

    const p3 = planCampaignClaim({ status: 'failed', attempts_count: 3 })
    expect(p3.allowed).toBe(false)
    expect(p3.reason).toMatch(/attempt/i)
  })

  it('sending -> rejected if fresh; recovered if stale', () => {
    const now = 1000000
    const fresh = planCampaignClaim(
      { status: 'sending', attempts_count: 1, locked_at: new Date(now - 1000).toISOString() },
      { nowMs: now, staleMs: 15000 },
    )
    expect(fresh.allowed).toBe(false)
    expect(fresh.reason).toMatch(/sending/i)

    const stale = planCampaignClaim(
      { status: 'sending', attempts_count: 1, locked_at: new Date(now - 20000).toISOString() },
      { nowMs: now, staleMs: 15000 },
    )
    expect(stale.allowed).toBe(true)
    expect(stale.recovery).toBe(true)
    expect(stale.nextAttempts).toBe(2)
  })

  it('batch cap and terminal states', () => {
    const capped = planCampaignClaim({ status: 'partial', batches_count: 500 })
    expect(capped.allowed).toBe(false)
    expect(capped.reason).toMatch(/batch/i)

    const sent = planCampaignClaim({ status: 'sent' })
    expect(sent.allowed).toBe(false)
    expect(sent.reason).toMatch(/sent/i)
  })

  it('max attempts constant and total cap defaults', () => {
    expect(MAX_SEND_ATTEMPTS).toBe(3)
    expect(MAX_BATCHES_HARD_CAP).toBe(500)
    expect(DEFAULT_MAX_TOTAL_RECIPIENTS).toBe(5000)
    expect(MAX_TOTAL_RECIPIENTS_HARD_CAP).toBe(20000)
    expect(parseMaxTotalRecipients(undefined)).toBe(5000)
    expect(parseMaxTotalRecipients('999999')).toBe(20000)
    expect(parseMaxTotalRecipients('abc')).toBe(5000)
  })

  it('nextCampaignStatus semantics (partial-failure / retry)', () => {
    expect(nextCampaignStatus({ failedInBatch: 0, untriedRemaining: 5 })).toBe('partial')
    expect(nextCampaignStatus({ failedInBatch: 2, untriedRemaining: 3 })).toBe('partial')
    expect(nextCampaignStatus({ failedInBatch: 1, untriedRemaining: 0 })).toBe('failed')
    expect(nextCampaignStatus({ failedInBatch: 0, untriedRemaining: 0 })).toBe('sent')
  })
})

// ---------------------------------------------------------------------------
// source contract assertions
// ---------------------------------------------------------------------------

describe('source contract', () => {
  it('config has newsletter-autosend function', () => {
    const cfg = readFile('supabase/config.toml')
    expect(cfg).toContain('[functions.newsletter-autosend]')
    expect(cfg).toContain('verify_jwt = false')
  })

  it('migrations: 0072 adds partial + unique index + claim RPC', () => {
    const m72 = readFile('supabase/migrations/0072_newsletter_campaign_retry_batching.sql')
    expect(m72).toContain("'partial'")
    expect(m72).toContain('newsletter_campaigns_source_article_idx')
    expect(m72).toContain('claim_newsletter_campaign')
    expect(m72).toContain('create_newsletter_campaign_for_article')
  })

  it('migrations: 0073 queue + trigger + claim (no backfill)', () => {
    const m73 = readFile('supabase/migrations/0073_newsletter_auto_queue.sql')
    const lower = m73.toLowerCase()
    expect(m73).toContain('newsletter_auto_queue')
    expect(m73).toContain('queue_newsletter_on_publish')
    expect(m73).toContain('trg_articles_queue_newsletter')
    expect(m73).toContain('claim_newsletter_auto_queue')
    expect(lower).toContain('for update skip locked')
    // assert no backfill: the trigger's INSERT ... VALUES is fine, but a
    // backfill INSERT ... SELECT of already-published articles must not exist.
    expect(lower).not.toContain('insert into public.newsletter_auto_queue\nselect')
    expect(lower).not.toContain('insert into public.newsletter_auto_queue\n  select')
    expect(m73).not.toMatch(/where a\.status = 'published'/)
  })

  it('migrations: duplicate publish prevention + skip terminality', () => {
    const m73 = readFile('supabase/migrations/0073_newsletter_auto_queue.sql').toLowerCase()
    expect(m73).toContain('on conflict (article_id) do nothing')
    const m72 = readFile('supabase/migrations/0072_newsletter_campaign_retry_batching.sql')
    expect(m72.toLowerCase()).toContain('on conflict (source_article_id)')
    // claim queue excludes skipped/sent
    const start = m73.indexOf('claim_newsletter_auto_queue')
    const body = m73.slice(start, m73.indexOf('$$;', start))
    expect(body).toContain("status = 'pending'")
    expect(body).toContain("status = 'failed'")
    expect(body).not.toContain("'skipped'")
  })

  it('autosend function uses dedicated secret and calls sender', () => {
    const idx = readFile('supabase/functions/newsletter-autosend/index.ts')
    expect(idx).toContain('NEWSLETTER_AUTOSEND_WEBHOOK_SECRET')
    expect(idx).toContain('NEWSLETTER_WEBHOOK_SECRET')
    expect(idx).toContain('x-webhook-secret')
    expect(idx).toContain('/functions/v1/send-newsletter')
  })

  it('autosend uses claim + loop + create RPC + parseSenderResponse', () => {
    const idx = readFile('supabase/functions/newsletter-autosend/index.ts')
    expect(idx).toContain('claim_newsletter_auto_queue')
    expect(idx).toContain('create_newsletter_campaign_for_article')
    expect(idx).toContain('AUTOSEND_MAX_BATCH_CALLS_PER_RUN')
    expect(idx).toContain('parseSenderResponse')
  })

  it('sender uses batching, claim RPC, partial status, remaining', () => {
    const idx = readFile('supabase/functions/send-newsletter/index.ts')
    expect(idx).toContain('claim_newsletter_campaign')
    expect(idx).toContain('planCampaignClaim')
    expect(idx).toContain('nextCampaignStatus')
    expect(idx).toContain('remaining')
    expect(idx).toContain('loadEligibleSubscribers')
    expect(idx).toContain('MAX_TOTAL_RECIPIENTS')
  })

  it('workflow posts with autosend secret, schedule exists, and validates failure counts', () => {
    const wf = readFile('.github/workflows/newsletter-autosend.yml')
    expect(wf).toContain('NEWSLETTER_AUTOSEND_WEBHOOK_SECRET')
    expect(wf).toContain('newsletter-autosend')
    expect(wf).toContain("*/15 * * * *")
    expect(wf).toContain('x-webhook-secret')
    expect(wf).toContain('failed > 0')
    expect(wf).toContain('data.get("enabled") is False')
  })

  it('skip reasons covered and Arabic prefix exact', () => {
    const policy = readFile('supabase/functions/newsletter-autosend/_shared/autoCampaign.ts')
    expect(policy).toContain("missing_title")
    expect(policy).toContain("missing_content")
    expect(policy).toContain("missing_slug")
    expect(SUBJECT_PREFIX).toBe('جديد على Tech Vision DZ: ')
  })
})

// ---------------------------------------------------------------------------
// coverage: batching, partial failures, retry safety
// ---------------------------------------------------------------------------

describe('batching, partial, retry safety', () => {
  it('batching computes remaining correctly from pending', () => {
    const total = 125
    const batch = 100
    const untried = Math.max(0, total - batch)
    expect(untried).toBe(25)
    expect(nextCampaignStatus({ failedInBatch: 0, untriedRemaining: untried })).toBe('partial')
  })

  it('partial failure with no more untried -> failed (retryable)', () => {
    const status = nextCampaignStatus({ failedInBatch: 2, untriedRemaining: 0 })
    expect(status).toBe('failed')
  })

  it('all sent with no failures -> sent', () => {
    expect(nextCampaignStatus({ failedInBatch: 0, untriedRemaining: 0 })).toBe('sent')
  })

  it('retry safety: planCampaignClaim for failed at 3 rejected; stale sends bounded', () => {
    const maxed = planCampaignClaim({ status: 'failed', attempts_count: 3 })
    expect(maxed.allowed).toBe(false)

    const staleMax = planCampaignClaim(
      { status: 'sending', attempts_count: 3, locked_at: '2020-01-01T00:00:00Z' },
      { nowMs: Date.now(), staleMs: 1 },
    )
    expect(staleMax.allowed).toBe(false)
  })

  it('partial continuations exempt from attempt cap', () => {
    const p = planCampaignClaim({ status: 'partial', attempts_count: 5 })
    expect(p.allowed).toBe(true)
    expect(p.continuation).toBe(true)
    expect(p.nextAttempts).toBe(5)
  })

  it('max three attempts constant enforced in validation', () => {
    expect(MAX_SEND_ATTEMPTS).toBe(3)
  })
})
