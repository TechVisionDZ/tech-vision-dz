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
// CAMPAIGNS (admin UI)
//   Pass `campaign_id` to send a managed campaign:
//     * Content is loaded from the newsletter_campaigns row — never trusted
//       from the request body on the final-send path.
//     * `test_mode: true` sends a test to NEWSLETTER_TEST_EMAIL (must be an
//       active subscriber) and leaves the campaign untouched.
//     * A final send is claimed atomically (draft|failed -> sending) so
//       duplicate or concurrent invocations are rejected with 409.
//     * Retry is idempotent per recipient: only subscribers without an
//       existing 'sent' delivery row for the campaign are targeted again.
//     * Delivery counts/status/sent_at are written back to the campaign row.
//
// LEGACY (Phase 1, unchanged)
//   Without `campaign_id`, the request must carry `test_email` matching
//   NEWSLETTER_TEST_EMAIL. Subject/html/text come from the body and the
//   delivery log row carries no campaign FK.
//
// SAFETY
//   * MAX_RECIPIENTS (default 100, hard cap 100) caps how many emails are
//     sent per call; invalid configuration falls back to the default.
//   * NEWSLETTER_SITE_URL is required — fail closed, no localhost fallback.
//   * Test override narrows the recipient set but never bypasses eligibility.

import { corsHeaders, interceptCors } from './_shared/cors.ts'
import {
  createServiceClient,
  getUserIdFromToken,
  isAdminUser,
} from './_shared/supabase.ts'
import {
  canCampaignBeSent,
  canCampaignBeTested,
  isEligibleSubscriber,
  normalizeEmail,
  parseMaxRecipients,
  pendingRecipients,
  resolveSiteUrl,
} from './_shared/validation.ts'
import { renderEmailHtml, renderEmailText } from './_shared/template.ts'

const MAX_RECIPIENTS = parseMaxRecipients(Deno.env.get('MAX_RECIPIENTS'))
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
        .select('id, subject, html_content, text_content, status, recipient_count, sent_count, failed_count')
        .eq('id', campaignId)
        .maybeSingle()

      if (campaignError) {
        return json({ error: `Failed to load campaign: ${campaignError.message}` }, 500)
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
        if (!canCampaignBeSent(campaign.status)) {
          return json(
            { error: 'This campaign is already sending or has been sent.' },
            409,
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

    // --- load subscribers ---
    const fetchLimit = Math.max(MAX_RECIPIENTS * 2, 200)
    const { data: rows, error: fetchError } = await supabase
      .from('newsletter_subscribers')
      .select('id, email, is_active, unsubscribed_at, unsubscribe_token')
      .eq('is_active', true)
      .is('unsubscribed_at', null)
      .order('subscribed_at', { ascending: true })
      .limit(fetchLimit)

    if (fetchError) {
      return json({ error: `Failed to load subscribers: ${fetchError.message}` }, 500)
    }

    let eligible = (rows ?? []).filter(isEligibleSubscriber)

    // --- test recipient narrowing ---
    if (testTargetEmail) {
      eligible = eligible.filter((r) => normalizeEmail(r.email) === testTargetEmail)
      if (eligible.length === 0) {
        return json({ error: 'No eligible active subscriber matches the test address.' }, 400)
      }
    }

    // Final sends: the recipient set may not silently exceed the cap; refuse
    // loudly instead of truncating so an admin can never believe a partial
    // send was a full one.
    if (isFinalSend) {
      const { count, error: countError } = await supabase
        .from('newsletter_subscribers')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
        .is('unsubscribed_at', null)

      if (countError) {
        return json({ error: `Failed to count subscribers: ${countError.message}` }, 500)
      }
      if ((count ?? 0) > MAX_RECIPIENTS) {
        return json(
          {
            error:
              `Cannot send: ${count} active subscribers exceed the recipient cap of ${MAX_RECIPIENTS}.`,
          },
          400,
        )
      }
    }

    let recipients = eligible.slice(0, MAX_RECIPIENTS)

    // --- duplicate-send protection (final sends only) ---
    // An atomic claim flips draft|failed -> sending. A concurrent or repeated
    // invocation finds no claimable row and is rejected with 409.
    if (isFinalSend) {
      const alreadySent = await loadAlreadySentSubscriberIds(supabase, campaignId!)
      recipients = pendingRecipients(recipients, alreadySent)

      if (recipients.length === 0) {
        return json({
          ok: true,
          campaign_id: campaignId,
          recipients: 0,
          sent: 0,
          failed: 0,
          failures: [],
          test_override: false,
        })
      }

      const { data: claimed, error: claimError } = await supabase
        .from('newsletter_campaigns')
        .update({ status: 'sending' })
        .eq('id', campaignId!)
        .in('status', ['draft', 'failed'])
        .select('id')
        .maybeSingle()

      if (claimError) {
        return json({ error: `Failed to claim campaign: ${claimError.message}` }, 500)
      }
      if (!claimed) {
        return json(
          { error: 'This campaign is already sending or has been sent.' },
          409,
        )
      }
    }

    if (recipients.length === 0) {
      return json({ ok: true, campaign_id: campaignId, recipients: 0, sent: 0, failed: 0 })
    }

    // --- delivery ---
    let sentCount = 0
    let failedCount = 0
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
          const errText = truncate(
            logError?.message ?? 'delivery log insert returned no row',
            500,
          )
          failureReasons.push(errText)
          throw new Error(`Failed to persist delivery log: ${errText}`)
        }

        const logId = logRow.id

        // --- send via Resend ---
        // The delivery-log row id is the per-recipient Idempotency-Key, so a
        // retried send for the same logged recipient sticks to the existing
        // Resend idempotency behaviour.
        const result = await sendViaResend(resendApiKey, {
          from: fromEmail,
          to: subscriber.email,
          subject: sendSubject,
          html: emailHtml,
          text: emailText,
          idempotencyKey: logId,
          unsubscribeUrl,
        })

        if (result.status === 'sent') {
          sentCount += 1
          await supabase
            .from('newsletter_delivery_log')
            .update({
              status: 'sent',
              provider_message_id: result.providerMessageId,
              sent_at: new Date().toISOString(),
            })
            .eq('id', logId)
        } else {
          failedCount += 1
          const errText = truncate(result.error ?? 'Unknown error', 500)
          failureReasons.push(errText)
          await supabase
            .from('newsletter_delivery_log')
            .update({
              status: 'failed',
              error_text: errText,
              sent_at: new Date().toISOString(),
            })
            .eq('id', logId)

          // Abort on auth failure — no point continuing with invalid API key.
          if (result.error && /unauthorized|401/i.test(result.error)) {
            break
          }
        }
      }
    } catch (error) {
      // A mid-loop failure must not leave a campaign stuck in 'sending' —
      // reset it to its previous state so the admin can retry.
      if (isFinalSend) {
        await supabase
          .from('newsletter_campaigns')
          .update({ status: campaignStatus ?? 'failed' })
          .eq('id', campaignId!)
      }
      const message = error instanceof Error ? error.message : 'Unknown error'
      return json({ error: message }, 500)
    }

    // --- persist campaign outcome ---
    if (isFinalSend) {
      const finalStatus = failedCount > 0 && sentCount === 0 ? 'failed' : 'sent'
      await supabase
        .from('newsletter_campaigns')
        .update({
          status: finalStatus,
          sent_at: new Date().toISOString(),
          recipient_count: campaignPreviousCounts.recipient_count + recipients.length,
          sent_count: campaignPreviousCounts.sent_count + sentCount,
          failed_count: campaignPreviousCounts.failed_count + failedCount,
        })
        .eq('id', campaignId!)
      await supabase.from('admin_audit_log').insert({
        actor_id: actorUserId,
        action: 'newsletter_campaign_send',
        table_name: 'newsletter_campaigns',
        row_id: campaignId!,
        new_value: {
          status: finalStatus,
          recipient_count: campaignPreviousCounts.recipient_count + recipients.length,
          sent_count: campaignPreviousCounts.sent_count + sentCount,
          failed_count: campaignPreviousCounts.failed_count + failedCount,
        },
      })
    }

    return json({
      ok: true,
      campaign_id: campaignId,
      recipients: recipients.length,
      sent: sentCount,
      failed: failedCount,
      failures: failureReasons,
      test_override: isTestMode,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return json({ error: message }, 500)
  }
})

// ---- helpers ---------------------------------------------------------------

interface ResendResult {
  providerMessageId: string | null
  status: 'sent' | 'failed'
  error: string | null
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
  const response = await fetch(RESEND_ENDPOINT, {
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

  const raw: Record<string, unknown> = await response.json().catch(() => ({}))

  if (response.ok) {
    const id = typeof raw.id === 'string' ? raw.id : null
    return { providerMessageId: id, status: 'sent', error: null }
  }

  const message =
    (typeof raw.message === 'string' ? raw.message : null) ??
    (typeof raw.error === 'string' ? raw.error : null) ??
    `Resend HTTP ${response.status}`
  return { providerMessageId: null, status: 'failed', error: message }
}

async function authenticate(
  req: Request,
  supabase: ReturnType<typeof createServiceClient>,
): Promise<{ authorized: boolean; status?: number; reason?: string; userId?: string }> {
  const webhookSecret = Deno.env.get('NEWSLETTER_WEBHOOK_SECRET')
  const headerSecret = req.headers.get('x-webhook-secret')
  if (webhookSecret && headerSecret && headerSecret === webhookSecret) {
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
  const { data, error } = await supabase
    .from('newsletter_delivery_log')
    .select('subscriber_id')
    .eq('campaign_id', campaignId)
    .eq('status', 'sent')

  if (error) {
    throw new Error(`Failed to load delivery history: ${error.message}`)
  }

  const alreadySent = new Set<string>()
  for (const row of data ?? []) {
    if (typeof row.subscriber_id === 'string') {
      alreadySent.add(row.subscriber_id)
    }
  }
  return alreadySent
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

function truncate(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, max - 1) + '\u2026'
}