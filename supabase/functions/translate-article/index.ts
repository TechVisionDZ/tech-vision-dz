// translate-article Edge Function (Deno).
//
// Translates a published article from the source language (the primary
// language = Algerian Darija, code 'arq') into every active target language,
// then writes the finished translations into article_translations.
//
// INVOCATIONS
//   1. Webhook (System)  — Dashboard "Database Webhook" on translation_jobs
//                          INSERT/UPDATE. Header x-supabase-webhook-secret
//                          must equal the WEBHOOK_SECRET function secret.
//   2. Admin (JWT)       — supabase.functions.invoke from the admin editor.
//                          Authorization: Bearer <session JWT>; the caller
//                          must hold the 'admin' role.
//
// NEVER translates on a visitor request. Translations are cached rows; AI runs
// only on publish/republish, the admin button, or the sweep of pending jobs.

import { corsHeaders, interceptCors } from './_shared/cors.ts'
import {
  createServiceClient,
  getUserIdFromToken,
  isAdmin,
} from './_shared/supabase.ts'
import { createProvider } from './_shared/providers.ts'
import {
  isManualOnly,
  manualOnlyJobUpdate,
} from './_shared/manual-only.ts'
import { sourceHash, truncate } from './_shared/validation.ts'
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.112.4'
import { timingSafeEqualString } from './_shared/secrets.ts'

const MAX_ATTEMPTS = Number(Deno.env.get('MAX_TRANSLATION_ATTEMPTS') ?? '3')
const MAX_JOBS_PER_RUN = Number(Deno.env.get('MAX_JOBS_PER_RUN') ?? '20')
const MODEL = Deno.env.get('TRANSLATION_MODEL') ?? 'gpt-4.1-mini'
const TRANSLATE_TIMEOUT_MS = Number(Deno.env.get('TRANSLATE_TIMEOUT_MS') ?? '120000')
const STALE_CLAIM_MS = Number(Deno.env.get('STALE_CLAIM_MS') ?? '900000')

interface TranslationRow {
  article_id: string
  language_code: string
  title: string
  slug: string
  excerpt: string | null
  body: string | null
  seo_title: string | null
  meta_description: string | null
  keywords: string | null
  status: string
  source_content_hash: string | null
}

interface JobRow {
  article_id: string
  language_code: string
  status: string
  attempts_count: number
}

interface LanguageRow {
  code: string
  name: string
  native_name: string
  is_rtl: boolean
  is_primary: boolean
  is_active: boolean
  is_auto_translate: boolean
}

interface RequestContext {
  supabase: SupabaseClient
  provider: ReturnType<typeof createProvider>
}

class TranslationError extends Error {}

// ---- HTTP entry ------------------------------------------------------------

Deno.serve(async (req: Request) => {
  if (interceptCors(req)) return new Response('ok', { headers: corsHeaders })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Supabase service role not configured.' }, 500)
  }

  const supabase = createServiceClient(supabaseUrl, serviceRoleKey)
  const audited = await authenticate(req, supabase)
  if (!audited.authorized) {
    return json({ error: audited.reason ?? 'Unauthorized.' }, audited.status ?? 401)
  }

  try {
    const provider = createProvider(Deno.env.toObject())
    const context: RequestContext = { supabase, provider }

    const body = await parseBody(req)
    const jobs = await loadJobs(context, body) || []

    if (jobs.length === 0) {
      return json({ ok: true, processed: 0, translated: 0, failed: 0 })
    }

    const limited = jobs.slice(0, MAX_JOBS_PER_RUN)
    let translated = 0
    let failed = 0
    let skipped = 0

    for (const job of limited) {
      const outcome = await processJob(context, job, body?.force === true)
      if (outcome === 'translated') translated += 1
      else if (outcome === 'failed') failed += 1
      else skipped += 1
    }

    return json({
      ok: true,
      processed: limited.length,
      translated,
      failed,
      skipped,
      model: MODEL,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return json({ error: message }, 500)
  }
})

// ---- helpers ---------------------------------------------------------------

function json(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
  })
}

async function parseBody(req: Request): Promise<{
  article_id?: string
  language_code?: string
  force?: boolean
  limit?: number
} | null> {
  const contentType = req.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) return null
  try {
    const raw = await req.json()
    if (typeof raw !== 'object' || raw === null) return null
    return raw as {
      article_id?: string
      language_code?: string
      force?: boolean
      limit?: number
    }
  } catch {
    return null
  }
}

async function authenticate(
  req: Request,
  supabase: SupabaseClient,
): Promise<{ authorized: boolean; status?: number; reason?: string }> {
  const webhookSecret = Deno.env.get('WEBHOOK_SECRET')
  const headerSecret = req.headers.get('x-supabase-webhook-secret')
  if (timingSafeEqualString(headerSecret, webhookSecret)) {
    return { authorized: true }
  }

  const authorization = req.headers.get('authorization') ?? ''
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    return {
      authorized: false,
      status: 401,
      reason: 'Missing credentials: webhook secret or session token required.',
    }
  }

  const userId = await getUserIdFromToken(supabase, match[1])
  if (!userId) {
    return { authorized: false, status: 401, reason: 'Invalid session token.' }
  }
  const admin = await isAdmin(supabase, userId)
  if (!admin) {
    return {
      authorized: false,
      status: 403,
      reason: 'Only admins may invoke translation.',
    }
  }
  return { authorized: true }
}

async function loadJobs(
  context: RequestContext,
  body: { article_id?: string; language_code?: string; limit?: number } | null,
): Promise<JobRow[]> {
  const { supabase } = context
  if (body?.article_id) {
    let query = supabase
      .from('translation_jobs')
      .select('article_id, language_code, status, attempts_count')
      .eq('article_id', body.article_id)
    if (body.language_code) {
      query = query.eq('language_code', body.language_code)
    }
    const { data, error } = await query
    if (error) throw new Error(`Failed to load job: ${error.message}`)
    return data as JobRow[]
  }

  const limit = Math.min(
    MAX_JOBS_PER_RUN,
    Math.max(1, body?.limit ?? MAX_JOBS_PER_RUN),
  )
  const staleCutoff = new Date(Date.now() - STALE_CLAIM_MS)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ')
  const { data, error } = await supabase
    .from('translation_jobs')
    .select('article_id, language_code, status, attempts_count')
    .or(
      `status.in.(pending,failed),and(status.eq.translating,last_attempt_at.lt.${staleCutoff})`,
    )
    .order('created_at')
    .limit(limit)
  if (error) throw new Error(`Failed to load jobs: ${error.message}`)
  return data as JobRow[]
}

// ---- job processing --------------------------------------------------------

function claimJob(
  context: RequestContext,
  job: JobRow,
  force: boolean,
): Promise<boolean> {
  const { supabase } = context
  if (job.status === 'failed' && job.attempts_count >= MAX_ATTEMPTS && !force) {
    return Promise.resolve(false)
  }
  const statusSet = force ? ['pending', 'failed', 'outdated', 'completed'] : ['pending', 'failed']
  return supabase
    .from('translation_jobs')
    .update({ status: 'translating', last_attempt_at: new Date().toISOString() })
    .eq('article_id', job.article_id)
    .eq('language_code', job.language_code)
    .in('status', statusSet)
    .select()
    .then(({ error, data }) => !error && Array.isArray(data) && data.length > 0)
}

// Reclaims a job stuck in 'translating' (e.g. a previous invocation died or
// timed out mid-translation). Atomic: only the worker that flips the timestamp
// first wins, so two concurrent reclaim attempts can never double-translate.
function reclaimStaleTranslating(
  context: RequestContext,
  job: JobRow,
): Promise<boolean> {
  const { supabase } = context
  const cutoff = new Date(Date.now() - STALE_CLAIM_MS).toISOString()
  return supabase
    .from('translation_jobs')
    .update({ status: 'translating', last_attempt_at: new Date().toISOString() })
    .eq('article_id', job.article_id)
    .eq('language_code', job.language_code)
    .eq('status', 'translating')
    .lt('last_attempt_at', cutoff)
    .select()
    .then(({ error, data }) => !error && Array.isArray(data) && data.length > 0)
}

function completeJob(context: RequestContext, job: JobRow): Promise<void> {
  return context.supabase
    .from('translation_jobs')
    .update({ status: 'completed', error_message: null, updated_at: new Date().toISOString() })
    .eq('article_id', job.article_id)
    .eq('language_code', job.language_code)
    .then(({ error }) => {
      if (error) throw new Error(`Failed to finalize job: ${error.message}`)
    })
}

function failJob(context: RequestContext, job: JobRow, message: string): Promise<void> {
  const { supabase } = context
  const nextAttempts = job.attempts_count + 1
  return supabase
    .from('translation_jobs')
    .update({
      status: 'failed',
      error_message: truncate(message, 1000),
      last_attempt_at: new Date().toISOString(),
      attempts_count: nextAttempts,
      updated_at: new Date().toISOString(),
    })
    .eq('article_id', job.article_id)
    .eq('language_code', job.language_code)
    .then(({ error }) => {
      if (error) throw new Error(`Failed to record job failure: ${error.message}`)
    })
}

// Records a manual-only job without ever calling an AI provider. Completed
// jobs are left untouched so a manually authored translation is never
// disturbed; everything else becomes 'skipped' and drops out of the sweep.
function skipManualOnlyJob(context: RequestContext, job: JobRow): Promise<void> {
  const update = manualOnlyJobUpdate(job)
  if (!update) {
    return Promise.resolve()
  }
  return context.supabase
    .from('translation_jobs')
    .update({ ...update, updated_at: new Date().toISOString() })
    .eq('article_id', job.article_id)
    .eq('language_code', job.language_code)
    .then(({ error }) => {
      if (error) throw new Error(`Failed to mark job skipped: ${error.message}`)
    })
}

async function processJob(
  context: RequestContext,
  job: JobRow,
  force: boolean,
): Promise<'translated' | 'failed' | 'skipped'> {
  const { supabase, provider } = context

  const primary = await loadPrimaryLanguage(supabase)
  if (!primary) {
    await failJob(context, job, 'No primary (source) language configured.')
    return 'failed'
  }
  if (job.language_code === primary.code) {
    await completeJob(context, job)
    return 'skipped'
  }

  // Resolve the target language BEFORE claiming the job or calling a provider.
  // This is the authoritative server-side manual-only gate: even a pre-existing
  // pending/failed/outdated Russian job, a stale 'translating' claim, or a
  // direct admin invocation can never reach the AI provider.
  let language: LanguageRow
  try {
    language = await loadTargetLanguage(supabase, job.language_code)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown target language error'
    await failJob(context, job, message)
    return 'failed'
  }
  if (isManualOnly(language)) {
    await skipManualOnlyJob(context, job)
    return 'skipped'
  }

  if (job.status === 'completed' && !force) {
    return 'skipped'
  }

  const claimed = job.status === 'translating'
    ? await reclaimStaleTranslating(context, job)
    : await claimJob(context, job, force)
  if (!claimed) return 'skipped'

  try {
    const { source, targets } = await loadSourceAndTargets(supabase, job)
    const existing = targets.find((t) => t.language_code === job.language_code)

    const hash = await sourceHash(source, job.article_id)
    if (
      !force &&
      existing?.status === 'completed' &&
      existing.source_content_hash === hash
    ) {
      await completeJob(context, job)
      return 'skipped'
    }

    const aiResult = await provider.translate(
      {
        title: source.title,
        slug: source.slug,
        excerpt: source.excerpt,
        body: source.body,
        seoTitle: source.seo_title,
        metaDescription: source.meta_description,
        keywords: source.keywords,
      },
      { languageCode: language.code, languageName: language.name, nativeName: language.native_name, isMsa: language.code === 'ar' },
      { model: MODEL, timeoutMs: TRANSLATE_TIMEOUT_MS },
    )

    await upsertTranslation(supabase, {
      article_id: job.article_id,
      language_code: job.language_code,
      title: aiResult.title,
      slug: aiResult.slug,
      excerpt: aiResult.excerpt,
      body: aiResult.body,
      seo_title: aiResult.seoTitle,
      meta_description: aiResult.metaDescription,
      keywords: aiResult.keywords,
      status: 'completed',
      source_content_hash: hash,
    })

    await completeJob(context, job)
    return 'translated'
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown translation error'
    if (error instanceof TranslationError) {
      await failJob(context, job, message)
      return 'failed'
    }
    try {
      await failJob(context, job, message)
    } catch {
      // if recording the failure itself fails, swallow so the sweep continues
    }
    return 'failed'
  }
}

async function loadPrimaryLanguage(supabase: SupabaseClient): Promise<LanguageRow | null> {
  const { data, error } = await supabase
    .from('languages')
    .select('code, name, native_name, is_rtl, is_primary, is_active, is_auto_translate')
    .eq('is_primary', true)
    .limit(1)
  if (error) throw new Error(`Failed to load languages: ${error.message}`)
  const rows = data as LanguageRow[]
  return rows[0] ?? null
}

async function loadTargetLanguage(supabase: SupabaseClient, code: string): Promise<LanguageRow> {
  const { data, error } = await supabase
    .from('languages')
    .select('code, name, native_name, is_rtl, is_primary, is_active, is_auto_translate')
    .eq('code', code)
    .limit(1)
  if (error) throw new Error(`Failed to load target language: ${error.message}`)
  const rows = data as LanguageRow[]
  if (rows.length === 0) {
    throw new TranslationError(`Target language '${code}' is not registered.`)
  }
  return rows[0]
}

async function loadSourceAndTargets(
  supabase: SupabaseClient,
  job: JobRow,
): Promise<{ source: TranslationRow; targets: TranslationRow[] }> {
  const primary = await loadPrimaryLanguage(supabase)
  if (!primary) throw new TranslationError('No primary (source) language configured.')

  const { data: translations, error } = await supabase
    .from('article_translations')
    .select(
      'article_id, language_code, title, slug, excerpt, body, seo_title, meta_description, keywords, status, source_content_hash',
    )
    .eq('article_id', job.article_id)
  if (error) throw new Error(`Failed to load translations: ${error.message}`)

  const rows = (translations ?? []) as TranslationRow[]
  const source = rows.find((t) => t.language_code === primary.code)
  if (!source || source.status !== 'completed') {
    throw new TranslationError('The source translation is missing or not completed.')
  }
  return { source, targets: rows }
}

async function upsertTranslation(
  supabase: SupabaseClient,
  row: {
    article_id: string
    language_code: string
    title: string
    slug: string
    excerpt: string | null
    body: string | null
    seo_title: string | null
    meta_description: string | null
    keywords: string | null
    status: string
    source_content_hash: string | null
  },
): Promise<void> {
  const maxSlugAttempts = 6
  for (let attempt = 0; attempt < maxSlugAttempts; attempt += 1) {
    const slug = attempt === 0 ? row.slug : `${row.slug}-${attempt + 1}`
    const { error } = await supabase
      .from('article_translations')
      .upsert(
        {
          article_id: row.article_id,
          language_code: row.language_code,
          title: row.title,
          slug,
          excerpt: row.excerpt,
          body: row.body,
          seo_title: row.seo_title,
          meta_description: row.meta_description,
          keywords: row.keywords,
          status: row.status,
          provider: 'openai',
          model: MODEL,
          is_machine_generated: true,
          source_content_hash: row.source_content_hash,
          translated_at: new Date().toISOString(),
          last_attempt_at: new Date().toISOString(),
        },
        { onConflict: 'article_id,language_code' },
      )
    if (!error) return
    if (error.code === '23505') continue
    throw new Error(`Failed to save translation: ${error.message}`)
  }
  throw new TranslationError('Could not store translation: slug constraints exhausted.')
}