import { corsHeaders, interceptCors } from '../_shared/cors.ts'
import { timingSafeEqualString } from '../_shared/secrets.ts'
import { createServiceClient } from '../_shared/supabase.ts'

Deno.serve(async (req: Request) => {
  if (interceptCors(req)) return new Response('ok', { headers: corsHeaders })

  try {
    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed.' }, 405)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const webhookSecret = Deno.env.get('ACCOUNT_DELETION_WEBHOOK_SECRET')

    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: 'Supabase service role not configured.' }, 500)
    }
    if (!webhookSecret) {
      return json({ error: 'ACCOUNT_DELETION_WEBHOOK_SECRET is not configured.' }, 500)
    }

    const headerSecret = req.headers.get('x-webhook-secret')
    if (!timingSafeEqualString(headerSecret, webhookSecret)) {
      return json({ error: 'Unauthorized.' }, 401)
    }

    const supabase = createServiceClient(supabaseUrl, serviceRoleKey)
    const { data, error } = await supabase.rpc('process_expired_account_deletions')
    if (error) {
      return json({ error: 'Failed to process deletions.' }, 500)
    }

    return json({ ok: true, deleted: typeof data === 'number' ? data : 0 })
  } catch {
    return json({ error: 'Internal error.' }, 500)
  }
})

function json(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
  })
}
