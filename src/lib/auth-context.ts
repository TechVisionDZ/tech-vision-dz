import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

// Shared session/auth context.
//
// Lives outside the admin feature so public components (comments, header, ...)
// can depend on it without importing from admin internals. It exposes the
// authenticated session, the derived admin flag, and the Supabase
// Authentication Assurance Level (AAL) for the active session.
//
// The AAL values come directly from the Supabase Auth API
// (getAuthenticatorAssuranceLevel) — they are NOT read from localStorage or any
// client-set flag. mfaNeeded is the single source of truth for "this session
// must complete an MFA challenge before being considered fully authenticated".
// The actual authorization gates (RequireAdmin, AccountLayout) apply this.

export type Aal = 'aal1' | 'aal2' | null

export interface AuthState {
  loading: boolean
  session: Session | null
  isAdmin: boolean
  /**
   * Current assurance level of the active session, from Supabase Auth.
   * `null` when signed out.
   */
  aal: Aal
  /**
   * Next required assurance level. `'aal2'` when the current user has a
   * verified MFA factor (i.e. they must reach AAL2), otherwise `'aal1'`.
   */
  nextAal: Aal
  /**
   * True when the user has enrolled (and verified) an MFA factor and the
   * current session has not yet reached AAL2. This session must complete an
   * MFA challenge before accessing protected routes.
   */
  mfaNeeded: boolean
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
