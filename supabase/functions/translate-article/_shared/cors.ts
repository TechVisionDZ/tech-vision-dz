// CORS handling for the translate-article Edge Function.

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function interceptCors(req: Request): boolean {
  if (req.method.toLowerCase() !== 'options') return false
  return true
}