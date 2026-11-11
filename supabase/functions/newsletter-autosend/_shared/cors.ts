// CORS handling for the newsletter-autosend Edge Function.
// Mirrors send-newsletter/_shared/cors.ts — the automation caller sends the
// x-webhook-secret header, so it is listed here too.

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function interceptCors(req: Request): boolean {
  return req.method.toLowerCase() === 'options'
}
