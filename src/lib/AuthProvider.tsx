import { useEffect, useState, type ReactNode } from 'react'
import {
  isSupabaseConfigured,
  SUPABASE_CONFIG_ERROR,
  supabase,
} from './supabase/client'
import { AuthContext, type AuthState, type Aal } from './auth-context'
import type { Session } from '@supabase/supabase-js'
import { deriveMfaNeeded } from './auth-aal'

async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin')
  if (error) {
    return false
  }
  return data === true
}

// Fetch the current Authentication Assurance Level from Supabase Auth. This is
// the authoritative source of whether MFA is required (nextAal === 'aal2') and
// whether it has already been satisfied (currentLevel === 'aal2').
//
// The result is guaranteed non-null (defaults to 'aal1') so guards can rely on
// it as a stable signal once a session is loaded. A session without a verified
// MFA factor always reports nextLevel === 'aal1', so treating a failed AAL call
// as 'aal1' never forces MFA and never locks anyone out; the guards show a
// spinner until this resolves, so there is no transient permission window.
async function fetchAal(): Promise<{ aal: Aal; nextAal: Aal }> {
  try {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (error || !data) {
      return { aal: 'aal1', nextAal: 'aal1' }
    }
    return {
      aal: (data.currentLevel as Aal) ?? 'aal1',
      nextAal: (data.nextLevel as Aal) ?? 'aal1',
    }
  } catch {
    return { aal: 'aal1', nextAal: 'aal1' }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<AuthState['session']>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [aal, setAal] = useState<Aal>(null)
  const [nextAal, setNextAal] = useState<Aal>(null)

  useEffect(() => {
    let active = true

    async function applySession(currentSession: Session | null) {
      setSession(currentSession)
      if (!currentSession) {
        setIsAdmin(false)
        setAal(null)
        setNextAal(null)
        return
      }
      setIsAdmin(await fetchIsAdmin())
      const aalState = await fetchAal()
      if (!active) return
      setAal(aalState.aal)
      setNextAal(aalState.nextAal)
    }

    async function bootstrap() {
      if (!isSupabaseConfigured) {
        if (!active) return
        setSession(null)
        setIsAdmin(false)
        setAal(null)
        setNextAal(null)
        setLoading(false)
        return
      }

      const { data } = await supabase.auth.getSession()
      if (!active) return
      await applySession(data.session)
      setLoading(false)
    }

    void bootstrap()

    if (!isSupabaseConfigured) {
      return () => {
        active = false
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!active) return
      void applySession(currentSession)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function signIn(email: string, password: string) {
    if (!isSupabaseConfigured) {
      return { error: SUPABASE_CONFIG_ERROR }
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? error.message : null }
  }

  async function signOut() {
    if (!isSupabaseConfigured) {
      setSession(null)
      setIsAdmin(false)
      setAal(null)
      setNextAal(null)
      return
    }

    await supabase.auth.signOut()
    setSession(null)
    setIsAdmin(false)
    setAal(null)
    setNextAal(null)
  }

  const value: AuthState = {
    loading,
    session,
    isAdmin,
    aal,
    nextAal,
    mfaNeeded: deriveMfaNeeded(aal, nextAal),
    signIn,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
