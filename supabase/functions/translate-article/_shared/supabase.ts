// Shared Supabase plumbing for the translate-article Edge Function.
//
// The service-role client runs with RLS bypass so it can read the source
// translation, write target translations and manage translation_jobs. It is
// used ONLY server-side, never by the browser.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.112.4'

export function createServiceClient(
  url: string,
  serviceRoleKey: string,
): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// Resolves a browser session's user id from its access token. Uses a
// separate client so the JWT is never confused with the service role.
export async function getUserIdFromToken(
  supabase: SupabaseClient,
  accessToken: string,
): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser(accessToken)
  if (error || !data.user) return null
  return data.user.id
}

// Admin check mirrors public.is_admin(): user must hold a role named 'admin'.
// Runs through the service client (bypasses RLS) with auth.uid() absent, so it
// verifies the caller's uid explicitly.
export async function isAdmin(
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