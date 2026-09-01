import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

// Shared session/auth context.
//
// Lives outside the admin feature so public components (comments, header, ...)
// can depend on it without importing from admin internals. It exposes the
// authenticated session and derived admin flag. The actual authorization gate
// (RequireAdmin) remains in the admin feature.

export interface AuthState {
  loading: boolean
  session: Session | null
  isAdmin: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}