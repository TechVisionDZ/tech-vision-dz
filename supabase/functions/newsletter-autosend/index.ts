// newsletter-autosend Edge Function (Deno).
//
// Phase 2 automatic newsletter dispatch. It is deliberately NOT a sender: it
// claims durable publish-time queue rows (migration 0073) and delegates the
// actual delivery to the existing send-newsletter function, unchanged. The
// subscriber eligibility rules, unsubscribe handling, delivery log, and
// per-recipient idempotency all stay in that one sender.
//
// FLOW
//   articles.status -> 'published'  (existing publish flow)
//     -> queue_newsletter_on_publish() inserts one newsletter_auto_queue row
//     -> this function claims rows (claim_newsletter_auto_queue, SKIP LOCKED)
//     -> builds an Arabic campaign from the primary-language translation
//     -> creates one campaign per article (create_newsletter_campaign_for_article,
//        ON CONFLICT DO NOTHING) and stores its id on the queue row
//     -> calls send-newsletter with { campaign_id }, looping while it reports
//        `remaining` (safe batches for lists larger than one batch)
//
// AUTHORIZATION — two accepted credentials, neither is the sender's secret:
//   * Scheduler: x-webhook-secret must match
//     NEWSLETTER_AUTOSEND_WEBHOOK_SECRET (dedicated to this function).
//   * Admin session: Authorization: Bearer <session JWT>, re-verified against
//     the admin role on every request.
//   The sender's NEWSLETTER_WEBHOOK_SECRET is used only as an *outbound*
//   credential when this function calls send-newsletter.
//
// SAFETY
//   * Automatic sending is OFF by default: with NEWSLETTER_AUTOSEND_ENABLED not
//     exactly "true" the function returns immediately and touches no DB row.
//   * Never backfills: only rows enqueued by the publish trigger are processed.
//   * 'skipped' is terminal — a skipped article is never auto-sent later.
//   * At most three queue attempts per article; stale 'processing' rows are
//     reclaimed after a 15-minute lease.
//   * No secret is read from or written to the database; no Resend API call is
//     made here (the sender owns that).

import { corsHeaders, interceptCors } from './_shared/cors.ts'
import {
  createServiceClient,
  getUserIdFromToken,
  isAdminUser,
} from './_shared/supabase.ts'
import { buildArticleCampaign, isHttpsUrl } from './_shared/autoCampaign.ts'
import {
  AUTOSEND_MAX_BATCH_CALLS_PER_RUN,
  isAutosendEnabled,
  isValidWebhookSecret,
  parseAutosendMaxPerRun,
  parseSenderResponse,
  resolveAutosendSiteUrl,
  type SenderResponseValidation,
} from './_shared/policy.ts'

interface QueueRow {
  article_id: string
  status: string
  attempts_count: number
  campaign_id: string | null
  reason?: string | null
  last_error?: string | null
}

interface TranslationRow {
  language_code: string | null
  title: string | null
  excerpt: string | null
  body: string | null
  slug: string | null
}

interface MediaRow {
  role: string | null
  media: { bucket: string | null; storage_path: string | null } | null
}

interface ArticleRow {
  id: string
  status: string | null
  article_translations: TranslationRow[] | null
  article_media: MediaRow[] | null
}

type Outcome = { outcome: 'dispatched' | 'skipped' | 'failed'; reason?: string }

Deno.serve(async (req: Request) => {
  if (interceptCors(req)) return json({ ok: true })

  try {
    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed.' }, 405)
    }

    // --- env ---
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const autosendSecret = (Deno.env.get('NEWSLETTER_AUTOSEND_WEBHOOK_SECRET') ?? '').trim()
    const senderSecret = (Deno.env.get('NEWSLETTER_WEBHOOK_SECRET') ?? '').trim()
    const siteUrl = resolveAutosendSiteUrl(Deno.env.get('NEWSLETTER_SITE_URL'))
    const enabled = isAutosendEnabled(Deno.env.get('NEWSLETTER_AUTOSEND_ENABLED'))
    const maxPerRun = parseAutosendMaxPerRun(
      Deno.env.get('NEWSLETTER_AUTOSEND_MAX_PER_RUN'),
    )

    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: 'Supabase service role not configured.' }, 500)
    }
    if (!autosendSecret) {
      return json({ error: 'NEWSLETTER_AUTOSEND_WEBHOOK_SECRET is not configured.' }, 500)
    }
    if (!siteUrl) {
      return json({ error: 'NEWSLETTER_SITE_URL is not configured.' }, 500)
    }

    const supabase = createServiceClient(supabaseUrl, serviceRoleKey)

    // --- authorization ---
    const auth = await authenticate(req, supabase, autosendSecret)
    if (!auth.authorized) {
      return json({ error: auth.reason ?? 'Unauthorized.' }, auth.status ?? 401)
    }

    // --- kill switch: automatic sending is disabled unless explicitly on ---
    if (!enabled) {
      return json({
        ok: true,
        enabled: false,
        claimed: 0,
        dispatched: 0,
        skipped: 0,
        failed: 0,
        results: [],
      })
    }

    if (!senderSecret) {
      return json({ error: 'NEWSLETTER_WEBHOOK_SECRET is not configured.' }, 500)
    }

    const primaryLanguage = await resolvePrimaryLanguageCode(supabase)

    // --- claim queue rows (atomic, SKIP LOCKED) ---
    const { data: claimedRows, error: claimError } = await supabase.rpc(
      'claim_newsletter_auto_queue',
      { p_limit: maxPerRun },
    )
    if (claimError) {
      return json({ error: `Failed to claim queue: ${claimError.message}` }, 500)
    }

    const rows = (claimedRows ?? []) as QueueRow[]
    const results: Array<{ article_id: string } & Outcome> = []
    let dispatched = 0
    let skipped = 0
    let failed = 0

    for (const row of rows) {
      const result = await processRow(
        supabase,
        row,
        { siteUrl, primaryLanguage, supabaseUrl, senderSecret },
      )
      if (result.outcome === 'dispatched') dispatched += 1
      else if (result.outcome === 'skipped') skipped += 1
      else failed += 1

      await markQueueRow(supabase, row.article_id, result)
      results.push({ article_id: row.article_id, ...result })
    }

    return json({
      ok: true,
      enabled: true,
      claimed: rows.length,
      dispatched,
      skipped,
      failed,
      results,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return json({ error: message }, 500)
  }
})

// ---------------------------------------------------------------------------
// One queue row -> campaign -> sender
// ---------------------------------------------------------------------------

async function processRow(
  supabase: ReturnType<typeof createServiceClient>,
  row: QueueRow,
  ctx: {
    siteUrl: string
    primaryLanguage: string
    supabaseUrl: string
    senderSecret: string
  },
): Promise<Outcome> {
  const { data: article, error: articleError } = await supabase
    .from('articles')
    .select(
      'id, status, article_translations(language_code, title, excerpt, body, slug), article_media(role, media(bucket, storage_path))',
    )
    .eq('id', row.article_id)
    .maybeSingle()

  if (articleError) {
    return { outcome: 'failed', reason: `Failed to load article: ${articleError.message}` }
  }
  if (!article) {
    // The article was deleted; there is nothing to send and nothing to retry.
    return { outcome: 'skipped', reason: 'article_not_found' }
  }

  const typedArticle = article as unknown as ArticleRow
  if (typedArticle.status !== 'published') {
    return { outcome: 'skipped', reason: 'article_not_published' }
  }

  const translations = Array.isArray(typedArticle.article_translations)
    ? typedArticle.article_translations
    : []
  const translation =
    translations.find((t) => t?.language_code === ctx.primaryLanguage) ??
    translations.find((t) => t?.language_code === 'ar')
  if (!translation) {
    return { outcome: 'skipped', reason: 'missing_ar_translation' }
  }

  const built = buildArticleCampaign({
    title: translation.title,
    excerpt: translation.excerpt,
    body: translation.body,
    slug: translation.slug,
    siteUrl: ctx.siteUrl,
    coverImageUrl: resolveCoverUrl(supabase, typedArticle.article_media),
  })
  if (!built.ok) {
    return { outcome: 'skipped', reason: built.reason }
  }

  // --- one campaign per article (idempotent under concurrency) ---
  const { data: createdId, error: createError } = await supabase.rpc(
    'create_newsletter_campaign_for_article',
    {
      p_article_id: row.article_id,
      p_subject: built.subject,
      p_html_content: built.htmlContent,
      p_text_content: built.textContent,
    },
  )
  if (createError) {
    return { outcome: 'failed', reason: `Failed to create campaign: ${createError.message}` }
  }

  let campaignId = typeof createdId === 'string' && createdId.length > 0 ? createdId : null
  if (!campaignId) {
    // A campaign already exists for this article (this run lost a race, or a
    // previous run already created it). Resume that same campaign.
    const { data: existing, error: existingError } = await supabase
      .from('newsletter_campaigns')
      .select('id')
      .eq('source_article_id', row.article_id)
      .maybeSingle()
    if (existingError) {
      return { outcome: 'failed', reason: `Failed to load campaign: ${existingError.message}` }
    }
    campaignId = typeof existing?.id === 'string' ? existing.id : null
  }
  if (!campaignId) {
    return { outcome: 'failed', reason: 'campaign_unresolved' }
  }

  await supabase
    .from('newsletter_auto_queue')
    .update({ campaign_id: campaignId })
    .eq('article_id', row.article_id)

  // --- delegate to the existing sender, one batch per call ---
  let calls = 0
  let remaining = 0

  while (calls < AUTOSEND_MAX_BATCH_CALLS_PER_RUN) {
    calls += 1
    const call = await invokeSender(ctx.supabaseUrl, ctx.senderSecret, campaignId)

    if (call.isRecipientLimitExceeded) {
      return {
        outcome: 'failed',
        reason: truncate(call.error ?? 'recipient_limit_exceeded', 500),
      }
    }

    if (!call.valid) {
      // Check if campaign was completed on DB despite sender error response
      const dbStatus = await getCampaignStatus(supabase, campaignId)
      if (dbStatus === 'sent') {
        return { outcome: 'dispatched' }
      }
      return {
        outcome: 'failed',
        reason: truncate(call.error ?? 'Invalid response from send-newsletter', 500),
      }
    }

    if (call.uncertain > 0) {
      return {
        outcome: 'failed',
        reason: `Batch contained ${call.uncertain} uncertain delivery outcome(s). Delivery paused.`,
      }
    }

    const currentStatus = call.status ?? (await getCampaignStatus(supabase, campaignId))

    if (currentStatus === 'sent' || call.remaining === 0) {
      return { outcome: 'dispatched' }
    }

    if (currentStatus === 'partial' && call.remaining > 0) {
      remaining = call.remaining
      continue
    }

    if (currentStatus === 'failed') {
      return {
        outcome: 'failed',
        reason: truncate(call.error ?? 'Campaign delivery failed.', 500),
      }
    }

    return {
      outcome: 'failed',
      reason: `Unexpected campaign status after batch: ${currentStatus}`,
    }
  }

  if (remaining > 0) {
    return {
      outcome: 'failed',
      reason: `batch budget reached with ${remaining} recipients remaining`,
    }
  }

  return { outcome: 'dispatched' }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function markQueueRow(
  supabase: ReturnType<typeof createServiceClient>,
  articleId: string,
  result: Outcome,
): Promise<void> {
  const patch: Record<string, unknown> = {
    status:
      result.outcome === 'dispatched'
        ? 'sent'
        : result.outcome === 'skipped'
          ? 'skipped'
          : 'failed',
    reason: result.outcome === 'skipped' ? result.reason ?? null : null,
    last_error: result.outcome === 'failed' ? result.reason ?? null : null,
  }

  const { error } = await supabase
    .from('newsletter_auto_queue')
    .update(patch)
    .eq('article_id', articleId)
  if (error) {
    // Never throw here: one bookkeeping failure must not abort the run and
    // leave other claimed rows stuck in 'processing'.
    console.error(`failed to update queue row ${articleId}: ${error.message}`)
  }
}

async function resolvePrimaryLanguageCode(
  supabase: ReturnType<typeof createServiceClient>,
): Promise<string> {
  const { data, error } = await supabase
    .from('languages')
    .select('code')
    .eq('is_primary', true)
    .maybeSingle()
  if (error || typeof data?.code !== 'string' || data.code.length === 0) {
    return 'ar'
  }
  return data.code
}

function resolveCoverUrl(
  supabase: ReturnType<typeof createServiceClient>,
  links: MediaRow[] | null,
): string | null {
  const list = Array.isArray(links) ? links : []
  const link = list.find((item) => item?.role === 'cover')
  const media = link?.media ?? null
  if (!media?.bucket || !media?.storage_path) return null
  const { data } = supabase.storage.from(media.bucket).getPublicUrl(media.storage_path)
  const publicUrl = data?.publicUrl
  return isHttpsUrl(publicUrl) ? publicUrl.trim() : null
}

async function getCampaignStatus(
  supabase: ReturnType<typeof createServiceClient>,
  campaignId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('newsletter_campaigns')
    .select('status')
    .eq('id', campaignId)
    .maybeSingle()
  if (error) return null
  return typeof data?.status === 'string' ? data.status : null
}

async function invokeSender(
  supabaseUrl: string,
  senderSecret: string,
  campaignId: string,
): Promise<SenderResponseValidation> {
  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/send-newsletter`
  let response: Response
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-webhook-secret': senderSecret,
      },
      body: JSON.stringify({ campaign_id: campaignId }),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'network error'
    return {
      valid: false,
      httpStatus: 0,
      ok: false,
      status: null,
      recipients: 0,
      sent: 0,
      failed: 0,
      uncertain: 0,
      remaining: -1,
      error: truncate(message, 500),
      reason: 'network_error',
      isRecipientLimitExceeded: false,
    }
  }

  const raw = await response.json().catch(() => null)
  return parseSenderResponse(response.status, raw)
}

async function authenticate(
  req: Request,
  supabase: ReturnType<typeof createServiceClient>,
  autosendSecret: string,
): Promise<{ authorized: boolean; status?: number; reason?: string }> {
  const headerSecret = req.headers.get('x-webhook-secret')
  if (isValidWebhookSecret(headerSecret, autosendSecret)) {
    return { authorized: true }
  }

  const authorization = req.headers.get('authorization') ?? ''
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    return {
      authorized: false,
      status: 401,
      reason: 'Missing credentials: autosend webhook secret or admin session token required.',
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
      reason: 'Only admins may run newsletter autosend.',
    }
  }
  return { authorized: true }
}

function json(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
  })
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max - 1) + '\u2026'
}
