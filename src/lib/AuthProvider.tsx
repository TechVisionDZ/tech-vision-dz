import { useEffect, useState, type ReactNode } from 'react'
import {
  isSupabaseConfigured,
  SUPABASE_CONFIG_ERROR,
  supabase,
} from './supabase/client'
import { AuthContext, type AuthState } from './auth-context'

async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin')
  if (error) {
    return false
  }
  return data === true
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<AuthState['session']>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let active = true

    async function bootstrap() {
      if (!isSupabaseConfigured) {
        if (!active) return
        setSession(null)
        setIsAdmin(false)
        setLoading(false)
        return
      }

      const { data } = await supabase.auth.getSession()
      if (!active) return
      setSession(data.session)
      if (data.session) {
        setIsAdmin(await fetchIsAdmin())
      } else {
        setIsAdmin(false)
      }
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
      setSession(currentSession)
      if (currentSession) {
        void fetchIsAdmin().then((admin) => {
          if (active) setIsAdmin(admin)
        })
      } else {
        setIsAdmin(false)
      }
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
      return
    }

    await supabase.auth.signOut()
    setSession(null)
    setIsAdmin(false)
  }

  const value: AuthState = { loading, session, isAdmin, signIn, signOut }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}