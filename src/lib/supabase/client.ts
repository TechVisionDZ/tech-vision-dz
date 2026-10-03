import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const SUPABASE_CONFIG_ERROR =
  'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your environment before running the app.'

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey,
)

function createMissingSupabaseClient(): SupabaseClient {
  const missingClient = {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => undefined } },
      }),
      signInWithPassword: async () => ({
        data: { session: null, user: null },
        error: { message: SUPABASE_CONFIG_ERROR },
      }),
      signOut: async () => ({ error: { message: SUPABASE_CONFIG_ERROR } }),
    },
    storage: {
      from: () => ({
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
        upload: async () => ({ error: { message: SUPABASE_CONFIG_ERROR } }),
        remove: async () => ({ error: { message: SUPABASE_CONFIG_ERROR } }),
      }),
    },
    from: () => {
      throw new Error(SUPABASE_CONFIG_ERROR)
    },
    rpc: async () => ({
      data: null,
      error: { message: SUPABASE_CONFIG_ERROR, code: 'CONFIG_ERROR' },
    }),
  } as unknown as SupabaseClient

  return missingClient
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        experimental: { passkey: true },
      },
    })
  : createMissingSupabaseClient()

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error(SUPABASE_CONFIG_ERROR)
  }
  return supabase
}
