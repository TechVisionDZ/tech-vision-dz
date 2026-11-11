// Server-side Supabase client for the newsletter-autosend Edge Function.
//
// Uses the service-role key to bypass RLS for queue claims and article reads.
// Runs server-side only, never exposed to the browser. A private copy of the
// send-newsletter helper: Supabase bundles each function directory
// independently, so cross-function imports are intentionally avoided.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.112.4'

export function createServiceClient(
  url: string,
  serviceRoleKey: string,
): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// Resolves a browser session's user id from its access token. Uses a separate
// client so the admin JWT path is never confused with the webhook path. The
// access token is verified server-side against the Auth service, so a forged
// or expired token resolves to null.
export async function getUserIdFromToken(
  supabase: SupabaseClient,
  accessToken: string,
): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser(accessToken)
  if (error || !data.user) return null
  return data.user.id
}

// Admin check mirrors public.is_admin(): the user must hold a role named
// 'admin'. Runs through the service client (RLS bypass) because the caller's
// auth.uid() is absent here — the verified user id is passed explicitly.
export async function isAdminUser(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('roles!inner(name)')
    .eq('user_id', userId)
    .eq('roles.name', 'admin')
    .limit(1)
  if (error) return false
  return Array.isArray(data) && data.length > 0
}
