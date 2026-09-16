// CORS handling for the send-newsletter Edge Function.

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function interceptCors(req: Request): boolean {
  return req.method.toLowerCase() === 'options'
}
