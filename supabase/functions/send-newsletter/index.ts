// send-newsletter Edge Function (Deno).
//
// Sends a newsletter to active subscribers via Resend. Designed for manual
// invocation (curl, Supabase dashboard), the admin UI, and server automation.
//
// AUTHORIZATION — two accepted credentials:
//   * Webhook: the x-webhook-secret header must match NEWSLETTER_WEBHOOK_SECRET
//     (server-to-server automation; unchanged from Phase 1).
//   * Admin session: Authorization: Bearer <session JWT>. The token is verified
//     server-side via auth.getUser() and the caller must hold the 'admin' role
//     (is_admin()-equivalent). The admin browser path never receives the
//     webhook secret — the function re-verifies the caller on every request.
//
// CAMPAIGNS (admin UI + automation)
//   Pass `campaign_id` to send a managed campaign:
//     * Content is loaded from the newsletter_campaigns row — never trusted
//       from the request body on the final-send path.
//     * `test_mode: true` sends a test to NEWSLETTER_TEST_EMAIL (must be an
//       active subscriber) and leaves the campaign untouched.
//     * A final send is claimed atomically by claim_newsletter_campaign()
//       (migration 0072): draft|partial|failed|stale-sending -> sending. A
//       duplicate or concurrent invocation finds nothing to claim and gets 409.
//     * A campaign larger than one batch is sent in safe batches of at most
//       MAX_RECIPIENTS (default/hard cap 100) per call. The response reports
//       `remaining` separately from failed and uncertain deliveries; failed
//       outcomes return a non-2xx response and can never produce 'sent'.
//     * Retries exclude confirmed successes and reuse a stable provider key
//       per campaign/recipient. Provider idempotency is not exactly-once
//       delivery, especially after the provider's idempotency window expires.
//     * Attempts are bounded at three (MAX_SEND_ATTEMPTS); 'partial'
//       continuations do not consume an attempt, so a large list is not
//       mistaken for repeated failures.
//     * Delivery counts/status/sent_at are written back to the campaign row.
//
// LEGACY (Phase 1, unchanged)
//   Without `campaign_id`, the request must carry `test_email` matching
//   NEWSLETTER_TEST_EMAIL. Subject/html/text come from the body and the
//   delivery log row carries no campaign FK.
//
// SAFETY
//   * MAX_RECIPIENTS (default 100, hard cap 100) is the per-batch size;
//     invalid configuration falls back to the default.
//   * NEWSLETTER_MAX_TOTAL_RECIPIENTS (default 5000, hard cap 20000) is a
//     runaway guard only: past it the send is refused, never truncated.
//   * NEWSLETTER_SITE_URL is required — fail closed, no localhost fallback.
//   * Test override narrows the recipient set but never bypasses eligibility.

import { corsHeaders, interceptCors } from './_shared/cors.ts'
import { timingSafeEqualString } from './_shared/secrets.ts'
import {
  createServiceClient,
  getUserIdFromToken,
  isAdminUser,
} from './_shared/supabase.ts'
import {
  canCampaignBeTested,
  classifyProviderResponse,
  collectEligibleSubscribers,
  collectPagedUniqueValues,
  deliveryIdempotencyKey,
  isEligibleSubscriber,
  MAX_SEND_ATTEMPTS,
  nextCampaignStatus,
  normalizeEmail,
  parseMaxRecipients,
  parseMaxTotalRecipients,
  pendingRecipients,
  planCampaignClaim,
  resolveCampaignBatchOutcome,
  resolveSiteUrl,
  type SubscriberRow,
} from './_shared/validation.ts'
import { renderEmailHtml, renderEmailText } from './_shared/template.ts'

const MAX_RECIPIENTS = parseMaxRecipients(Deno.env.get('MAX_RECIPIENTS'))
const MAX_TOTAL_RECIPIENTS = parseMaxTotalRecipients(
  Deno.env.get('NEWSLETTER_MAX_TOTAL_RECIPIENTS'),
)
const STALE_CLAIM_MS = 15 * 60 * 1000
const SUBSCRIBER_PAGE_SIZE = 500
const DELIVERY_HISTORY_PAGE_SIZE = 500
const SUBJECT_MAX = 200
const HTML_MAX = 100_000
const TEXT_MAX = 100_000

const RESEND_ENDPOINT = 'https://api.resend.com/emails'

// ---- HTTP entry ------------------------------------------------------------

Deno.serve(async (req: Request) => {
  if (interceptCors(req)) return json({ ok: true })

  try {
    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed.' }, 405)
    }

    // --- env ---
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    const fromEmail = Deno.env.get('NEWSLETTER_FROM_EMAIL')
    const webhookSecret = Deno.env.get('NEWSLETTER_WEBHOOK_SECRET')
    const siteUrl = resolveSiteUrl(Deno.env.get('NEWSLETTER_SITE_URL'))

    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: 'Supabase service role not configured.' }, 500)
    }
    if (!resendApiKey) {
      return json({ error: 'RESEND_API_KEY is not configured.' }, 500)
    }
    if (!fromEmail) {
      return json({ error: 'NEWSLETTER_FROM_EMAIL is not configured.' }, 500)
    }
    if (!webhookSecret) {
      return json({ error: 'NEWSLETTER_WEBHOOK_SECRET is not configured.' }, 500)
    }

    // Fail closed: unsubscribe links must point at a real, explicitly
    // configured site. There is no fallback — a missing, blank, or non-http(s)
    // value refuses the request before any subscriber is loaded or sent to.
    if (!siteUrl) {
      return json({ error: 'NEWSLETTER_SITE_URL is not configured.' }, 500)
    }

    const supabase = createServiceClient(supabaseUrl, serviceRoleKey)

    // --- authorization ---
    // Accept either the webhook secret (server automation) or an admin session
    // JWT (admin browser). The caller is re-verified server-side on every
    // request, so the React route guard is never the security boundary.
    const auth = await authenticate(req, supabase)
    if (!auth.authorized) {
      return json({ error: auth.reason ?? 'Unauthorized.' }, auth.status ?? 401)
    }
    const actorUserId = auth.userId ?? null

    // --- body ---
    const body = await parseBody(req)
    if (!body) {
      return json({ error: 'Request body must be JSON.' }, 400)
    }

    const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
    const html = typeof body.html === 'string' ? body.html.trim() : ''
    const text = typeof body.text === 'string' ? body.text.trim() : null
    const testEmail = typeof body.test_email === 'string' ? body.test_email.trim() : null
    const campaignId =
      typeof body.campaign_id === 'string' && body.campaign_id.trim() !== ''
        ? body.campaign_id.trim()
        : null
    const testMode = campaignId != null && body.test_mode === true

    const configuredTestEmail = (Deno.env.get('NEWSLETTER_TEST_EMAIL') || '')
      .trim()
      .toLowerCase()

    // --- resolve the actual send targets ------------------------------------
    // Legacy (no campaign_id): a Phase-1 ad-hoc test to the configured test
    // address, content from the body. Managed: content always from the row.

    let sendSubject = subject
    let sendHtml = html
    let sendText = text
    let campaignStatus: string | null = null
    let campaignPreviousCounts = { recipient_count: 0, sent_count: 0, failed_count: 0 }
    let testTargetEmail: string | null = null

    if (campaignId == null) {
      // --------------------------------------------------------------------
      // Legacy ad-hoc path (Phase 1). Only the test override is allowed.
      // --------------------------------------------------------------------
      if (!testEmail) {
        return json(
          { error: 'campaign_id is required unless a test_email override is supplied.' },
          400,
        )
      }
      if (!configuredTestEmail) {
        return json({ error: 'Test recipient override is not enabled on this server.' }, 400)
      }
      if (normalizeEmail(testEmail) !== configuredTestEmail) {
        return json({ error: 'Test recipient override does not match the configured test address.' }, 400)
      }
      testTargetEmail = configuredTestEmail
    } else {
      // --------------------------------------------------------------------
      // Managed campaign.
      // --------------------------------------------------------------------
      const { data: campaign, error: campaignError } = await supabase
        .from('newsletter_campaigns')
        .select(
          'id, subject, html_content, text_content, status, recipient_count, sent_count, failed_count, attempts_count, batches_count, locked_at',
        )
        .eq('id', campaignId)
        .maybeSingle()

      if (campaignError) {
        return json({ error: 'Failed to load campaign.' }, 500)
      }
      if (!campaign) {
        return json({ error: 'Campaign not found.' }, 404)
      }
      campaignStatus = campaign.status
      campaignPreviousCounts = {
        recipient_count: campaign.recipient_count ?? 0,
        sent_count: campaign.sent_count ?? 0,
        failed_count: campaign.failed_count ?? 0,
      }

      if (testMode) {
        if (!canCampaignBeTested(campaign.status)) {
          return json(
            { error: 'Cannot send a test for a campaign that is not a draft.' },
            400,
          )
        }
        if (!configuredTestEmail) {
          return json({ error: 'Test recipient override is not enabled on this server.' }, 400)
        }
        testTargetEmail = configuredTestEmail
      } else {
        const plan = planCampaignClaim({
          status: campaign.status,
          attempts_count: campaign.attempts_count,
          batches_count: campaign.batches_count,
          locked_at: campaign.locked_at,
        })
        if (!plan.allowed) {
          const conflict =
            plan.reason === 'already sending' || plan.reason === 'already sent'
          return json(
            {
              error: conflict
                ? 'This campaign is already sending or has been sent.'
                : `Cannot send this campaign: ${plan.reason}.`,
            },
            conflict ? 409 : 400,
          )
        }
      }

      sendSubject = campaign.subject
      sendHtml = campaign.html_content
      sendText = campaign.text_content
    }

    // --- content validation (applies to whatever the send will actually use) ---
    if (sendSubject.length === 0 || sendSubject.length > SUBJECT_MAX) {
      return json({ error: `Subject is required (1-${SUBJECT_MAX} chars).` }, 400)
    }
    if (sendHtml.length === 0 && (!sendText || sendText.length === 0)) {
      return json({ error: 'At least html or text content is required.' }, 400)
    }
    if (sendHtml.length > HTML_MAX) {
      return json({ error: `html exceeds ${HTML_MAX} chars.` }, 400)
    }
    if (sendText && sendText.length > TEXT_MAX) {
      return json({ error: `text exceeds ${TEXT_MAX} chars.` }, 400)
    }

    const isTestMode = testTargetEmail != null
    const isFinalSend = campaignId != null && !isTestMode

    // --- load subscribers (paged, batched) ---
    let eligible: SubscriberRow[]
    let exceededRecipientLimit = false
    try {
      const loaded = await loadEligibleSubscribers(supabase, MAX_TOTAL_RECIPIENTS)
      eligible = loaded.recipients
      exceededRecipientLimit = loaded.exceededLimit
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      return json({ error: message }, 500)
    }

    // --- test recipient narrowing ---
    if (testTargetEmail) {
      eligible = eligible.filter((r) => normalizeEmail(r.email) === testTargetEmail)
      if (eligible.length === 0) {
        return json({ error: 'No eligible active subscriber matches the test address.' }, 400)
      }
    }

    // Final sends: a list larger than one batch is sent in safe batches. The
    // total ceiling is a runaway guard only — past it the send is refused
    // rather than silently truncated, so an admin can never mistake a partial
    // send for a full one.
    if (isFinalSend && exceededRecipientLimit) {
      return json(
        {
          ok: false,
          code: 'recipient_limit_exceeded',
          error: `Cannot send: active subscribers exceed the safety limit of ${MAX_TOTAL_RECIPIENTS}.`,
          limit: MAX_TOTAL_RECIPIENTS,
          eligible_at_least: MAX_TOTAL_RECIPIENTS + 1,
        },
        413,
      )
    }

    let recipients = eligible.slice(0, MAX_RECIPIENTS)
    let untriedRemaining = Math.max(0, eligible.length - recipients.length)
    let finalStatus: string | null = null

    // --- duplicate-send protection + atomic claim (final sends only) ---
    // claim_newsletter_campaign() flips draft|partial|failed|stale-sending ->
    // sending in one conditional UPDATE (migration 0072). A concurrent or
    // repeated invocation finds nothing to claim and is rejected with 409.
    // A 'partial' continuation does not consume an attempt; a failure retry or
    // an interrupted-job recovery does, bounded at MAX_SEND_ATTEMPTS.
    if (isFinalSend) {
      const pending = pendingRecipients(
        eligible,
        await loadAlreadySentSubscriberIds(supabase, campaignId!),
      )

      const { data: claimedId, error: claimError } = await supabase.rpc(
        'claim_newsletter_campaign',
        {
          p_id: campaignId!,
          p_max_attempts: MAX_SEND_ATTEMPTS,
          p_stale_seconds: Math.floor(STALE_CLAIM_MS / 1000),
        },
      )

      if (claimError) {
        return json({ error: 'Failed to claim campaign.' }, 500)
      }
      if (!claimedId) {
        return json(
          { error: 'This campaign is already sending or has been sent.' },
          409,
        )
      }

      if (pending.length === 0) {
        // Nothing left to deliver (fully sent on an earlier attempt, or the
        // list is empty): complete the campaign instead of leaving it stuck.
        const { error: completionError } = await supabase
          .from('newsletter_campaigns')
          .update({
            status: 'sent',
            locked_at: null,
            sent_at: new Date().toISOString(),
          })
          .eq('id', campaignId!)
        if (completionError) {
          return json(
            {
              ok: false,
              error: 'Failed to complete the campaign.',
            },
            500,
          )
        }
        return json({
          ok: true,
          campaign_id: campaignId,
          recipients: 0,
          sent: 0,
          failed: 0,
          failures: [],
          test_override: false,
          remaining: 0,
          status: 'sent',
        })
      }

      recipients = pending.slice(0, MAX_RECIPIENTS)
      untriedRemaining = Math.max(0, pending.length - recipients.length)
    }

    if (recipients.length === 0) {
      return json({
        ok: true,
        campaign_id: campaignId,
        recipients: 0,
        sent: 0,
        failed: 0,
        failures: [],
        test_override: isTestMode,
        remaining: 0,
        status: 'sent',
      })
    }

    // --- delivery ---
    let sentCount = 0
    let failedCount = 0
    let ambiguousCount = 0
    let attemptedCount = 0
    const failureReasons: string[] = []

    try {
      for (const subscriber of recipients) {
        const token = subscriber.unsubscribe_token!
        const unsubscribeUrl = `${siteUrl}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`

        const emailHtml = renderEmailHtml({
          bodyHtml: sendHtml,
          bodyText: sendText,
          siteUrl,
          unsubscribeUrl,
        })
        const emailText = renderEmailText({
          bodyHtml: sendHtml,
          bodyText: sendText,
          siteUrl,
          unsubscribeUrl,
        })

        // --- insert queued log entry ---
        // A delivery is only sent AFTER a delivery-log row exists. If the log
        // cannot be persisted the function aborts with a server error instead of
        // sending an untracked email or reporting a normal tracked delivery.
        const { data: logRow, error: logError } = await supabase
          .from('newsletter_delivery_log')
          .insert({
            campaign_id: campaignId,
            subscriber_id: subscriber.id,
            email: subscriber.email,
            status: 'queued',
            is_test: isTestMode,
          })
          .select('id')
          .single()

        if (logError || !logRow?.id) {
          throw new Error('Failed to persist the delivery record.')
        }

        const logId = logRow.id

        // --- send via Resend ---
        // Campaign keys are recipient-stable across new delivery-log rows.
        // Legacy ad-hoc tests have no retryable campaign identity.
        attemptedCount += 1
        const result = await sendViaResend(resendApiKey, {
          from: fromEmail,
          to: subscriber.email,
          subject: sendSubject,
          html: emailHtml,
          text: emailText,
          idempotencyKey: deliveryIdempotencyKey(
            campaignId,
            subscriber.id,
            isTestMode,
            logId,
          ),
          unsubscribeUrl,
        })

        if (result.status === 'sent') {
          sentCount += 1
          const { error: updateError } = await supabase
            .from('newsletter_delivery_log')
            .update({
              status: 'sent',
              provider_message_id: result.providerMessageId,
              sent_at: new Date().toISOString(),
            })
            .eq('id', logId)
          if (updateError) {
            throw new Error('Failed to persist the delivery outcome.')
          }
        } else if (result.status === 'ambiguous') {
          ambiguousCount += 1
          failureReasons.push(
            'A delivery outcome is uncertain; the recipient remains queued for retry.',
          )
          break
        } else {
          failedCount += 1
          const errText = 'The email provider rejected a delivery.'
          failureReasons.push(errText)
          const { error: updateError } = await supabase
            .from('newsletter_delivery_log')
            .update({
              status: 'failed',
              error_text: errText,
              sent_at: new Date().toISOString(),
            })
            .eq('id', logId)
          if (updateError) {
            throw new Error('Failed to persist the delivery outcome.')
          }

          // Abort on auth failure — no point continuing with invalid API key.
          if (result.statusCode === 401) {
            break
          }
        }
      }
    } catch {
      // A mid-loop failure must not leave a campaign stuck in 'sending':
      // release the lease and hand it back in a retryable state. A first-send
      // draft stays editable; anything else becomes 'failed' so it can be
      // retried immediately (and is bounded by MAX_SEND_ATTEMPTS).
      if (isFinalSend) {
        await supabase
          .from('newsletter_campaigns')
          .update({
            status: campaignStatus === 'draft' ? 'draft' : 'failed',
            locked_at: null,
          })
          .eq('id', campaignId!)
      }
      return json(
        {
          ok: false,
          error: 'Delivery could not be completed; the campaign can be retried.',
          recipients: attemptedCount,
          sent: sentCount,
          failed: failedCount,
          uncertain: ambiguousCount,
          remaining: untriedRemaining + Math.max(0, recipients.length - attemptedCount),
          failures: failureReasons,
        },
        500,
      )
    }

    const remainingRecipients =
      untriedRemaining + Math.max(0, recipients.length - attemptedCount)

    // --- persist campaign outcome ---
    if (isFinalSend) {
      finalStatus = nextCampaignStatus({
        failedInBatch: failedCount,
        ambiguousInBatch: ambiguousCount,
        untriedRemaining: remainingRecipients,
      })
      const completedAt = new Date().toISOString()
      const payload: Record<string, unknown> = {
        status: finalStatus,
        locked_at: null,
        recipient_count: campaignPreviousCounts.recipient_count + attemptedCount,
        sent_count: campaignPreviousCounts.sent_count + sentCount,
        failed_count: campaignPreviousCounts.failed_count + failedCount,
      }
      if (finalStatus === 'sent') {
        payload.sent_at = completedAt
      }
      const { error: campaignUpdateError } = await supabase
        .from('newsletter_campaigns')
        .update(payload)
        .eq('id', campaignId!)
      if (campaignUpdateError) {
        return json(
          {
            ok: false,
            error: 'Failed to persist the campaign delivery outcome.',
            recipients: attemptedCount,
            sent: sentCount,
            failed: failedCount,
            uncertain: ambiguousCount,
            remaining: remainingRecipients,
            status: finalStatus,
          },
          500,
        )
      }
      await supabase.from('admin_audit_log').insert({
        actor_id: actorUserId,
        action: 'newsletter_campaign_send',
        table_name: 'newsletter_campaigns',
        row_id: campaignId!,
        new_value: {
          status: finalStatus,
          recipient_count: campaignPreviousCounts.recipient_count + attemptedCount,
          sent_count: campaignPreviousCounts.sent_count + sentCount,
          failed_count: campaignPreviousCounts.failed_count + failedCount,
          remaining: remainingRecipients,
        },
      })
    }

    const outcome = resolveCampaignBatchOutcome({
      failedInBatch: failedCount,
      ambiguousInBatch: ambiguousCount,
      untriedRemaining: remainingRecipients,
    })
    return json({
      ok: outcome.ok,
      campaign_id: campaignId,
      recipients: attemptedCount,
      sent: sentCount,
      failed: failedCount,
      uncertain: ambiguousCount,
      failures: failureReasons,
      test_override: isTestMode,
      remaining: remainingRecipients,
      status: finalStatus ?? undefined,
      ...(outcome.ok
        ? {}
        : { error: 'One or more deliveries failed or have an uncertain outcome.' }),
    }, outcome.httpStatus)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return json({ error: message }, 500)
  }
})

// ---- helpers ---------------------------------------------------------------

interface ResendResult {
  providerMessageId: string | null
  status: 'sent' | 'failed' | 'ambiguous'
  statusCode: number | null
}

async function sendViaResend(
  apiKey: string,
  params: {
    from: string
    to: string
    subject: string
    html: string
    text: string
    idempotencyKey: string
    unsubscribeUrl: string
  },
): Promise<ResendResult> {
  let response: Response
  try {
    response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Idempotency-Key': params.idempotencyKey,
      },
      body: JSON.stringify({
        from: params.from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
        headers: {
          'List-Unsubscribe': `<${params.unsubscribeUrl}>`,
        },
      }),
    })
  } catch {
    return {
      providerMessageId: null,
      status: 'ambiguous',
      statusCode: null,
    }
  }

  const status = classifyProviderResponse(response.status)
  if (status === 'ambiguous') {
    return {
      providerMessageId: null,
      status,
      statusCode: response.status,
    }
  }
  if (status === 'failed') {
    return {
      providerMessageId: null,
      status,
      statusCode: response.status,
    }
  }

  const raw: Record<string, unknown> = await response.json().catch(() => ({}))
  const id = typeof raw.id === 'string' ? raw.id : null
  return {
    providerMessageId: id,
    status,
    statusCode: response.status,
  }
}

async function authenticate(
  req: Request,
  supabase: ReturnType<typeof createServiceClient>,
): Promise<{ authorized: boolean; status?: number; reason?: string; userId?: string }> {
  const webhookSecret = Deno.env.get('NEWSLETTER_WEBHOOK_SECRET')
  const headerSecret = req.headers.get('x-webhook-secret')
  if (timingSafeEqualString(headerSecret, webhookSecret)) {
    return { authorized: true }
  }

  const authorization = req.headers.get('authorization') ?? ''
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    return {
      authorized: false,
      status: 401,
      reason: 'Missing credentials: webhook secret or admin session token required.',
    }
  }

  const userId = await getUserIdFromToken(supabase, match[1])
  if (!userId) {
    return { authorized: false, status: 401, reason: 'Invalid session token.' }
  }
  const admin = await isAdminUser(supabase, userId)
  if (!admin) {
    return {
      authorized: false,
      status: 403,
      reason: 'Only admins may send the newsletter.',
    }
  }
  return { authorized: true, userId }
}

async function loadAlreadySentSubscriberIds(
  supabase: ReturnType<typeof createServiceClient>,
  campaignId: string,
): Promise<Set<string>> {
  return collectPagedUniqueValues(
    async (offset, pageSize) => {
      const { data, error, count } = await supabase
        .from('newsletter_delivery_log')
        .select('id, subscriber_id', { count: 'exact' })
        .eq('campaign_id', campaignId)
        .eq('status', 'sent')
        .eq('is_test', false)
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1)

      if (error || count == null) {
        throw new Error('Failed to load campaign delivery history.')
      }
      return { rows: data ?? [], totalCount: count }
    },
    (row) => (typeof row.subscriber_id === 'string' ? row.subscriber_id : null),
    DELIVERY_HISTORY_PAGE_SIZE,
  )
}

// Loads at most the configured limit plus one eligible row, enough to reject
// an oversized campaign without retaining the entire subscriber list.
async function loadEligibleSubscribers(
  supabase: ReturnType<typeof createServiceClient>,
  max: number,
): Promise<{ recipients: SubscriberRow[]; exceededLimit: boolean }> {
  return collectEligibleSubscribers(
    async (offset, pageSize) => {
      const { data, error, count } = await supabase
        .from('newsletter_subscribers')
        .select('id, email, is_active, unsubscribed_at, unsubscribe_token', {
          count: 'exact',
        })
        .eq('is_active', true)
        .is('unsubscribed_at', null)
        .order('subscribed_at', { ascending: true })
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1)

      if (error || count == null) {
        throw new Error('Failed to load newsletter subscribers.')
      }
      return {
        rows: (data ?? []) as SubscriberRow[],
        totalCount: count,
      }
    },
    isEligibleSubscriber,
    max,
    SUBSCRIBER_PAGE_SIZE,
  )
}

function json(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
  })
}

async function parseBody(
  req: Request,
): Promise<Record<string, unknown> | null> {
  const contentType = req.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) return null
  try {
    const raw = await req.json()
    if (typeof raw !== 'object' || raw === null) return null
    return raw as Record<string, unknown>
  } catch {
    return null
  }
}
