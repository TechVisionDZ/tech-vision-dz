import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, NavLink } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { supabase } from '../../lib/supabase/client'
import {
  acceptLegalConsents,
  getLegalConsentStatus,
  isConsentCurrent,
  type LegalConsentStatus,
} from '../../lib/legal-consent'
import { consumePendingOAuthConsent } from '../../lib/registration-pending'
import { LegalConsentScreen } from './LegalConsentScreen'

// Guard for the public /account area. Any signed-in user (admin or normal) may
// manage their own account. Normal users are never routed to /admin here; that
// boundary is enforced separately by RequireAdmin. Guests are redirected to
// the login page, and a session that has not yet completed MFA (mfaNeeded) is
// sent to the MFA challenge before this area is shown. This prevents bypassing
// MFA by navigating directly to /account, /account/saved, or /account/security.
export function AccountLayout() {
  const { loading, session, mfaNeeded, aal, nextAal, isAdmin } = useAuth()
  const location = useLocation()
  const [registrationComplete, setRegistrationComplete] = useState<boolean | null>(null)
  const [consentResult, setConsentResult] = useState<{
    userId: string
    ok: boolean
    status: LegalConsentStatus | null
    error: string | null
  } | null>(null)
  const [consentAttempt, setConsentAttempt] = useState(0)

  useEffect(() => {
    let active = true
    const userId = session?.user?.id
    if (!userId || isAdmin) {
      return () => {
        active = false
      }
    }
    const activeUserId = userId
    async function load() {
      if (consumePendingOAuthConsent()) {
        await acceptLegalConsents()
      }
      const result = await getLegalConsentStatus()
      if (active) setConsentResult({ userId: activeUserId, ...result })
    }
    void load()
    return () => {
      active = false
    }
  }, [session?.user?.id, isAdmin, consentAttempt])

  useEffect(() => {
    let active = true
    async function load() {
      if (!session?.user?.id) {
        if (active) setRegistrationComplete(null)
        return
      }
      if (isAdmin) {
        if (active) setRegistrationComplete(true)
        return
      }
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('registration_completed_at')
          .eq('id', session.user.id)
          .maybeSingle()
        if (!active) return
        if (error) throw error
        const row = data as { registration_completed_at?: string | null } | null
        setRegistrationComplete(Boolean(row?.registration_completed_at))
      } catch {
        // A failed profile read must not trap the user on the loading screen.
        // The registration gate is a routing hint only; the database enforces
        // the required profile fields on write.
        if (active) setRegistrationComplete(true)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [session?.user?.id, isAdmin, location.pathname])

  if (loading) {
    return (
      <div className="page-section">
        <div className="container">
          <p className="empty-state">جارٍ تحميل الحساب...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/auth/login" replace />
  }

  // Wait for AAL to resolve before making an MFA gate decision. This avoids
  // the transient permission window between sign-in and the async AAL fetch
  // completing, and guarantees direct navigation to /account/* cannot slip
  // through while the assurance level is still being determined.
  if (aal === null || nextAal === null) {
    return (
      <div className="page-section">
        <div className="container">
          <p className="empty-state">جارٍ التحقق من الأمان...</p>
        </div>
      </div>
    )
  }

  // A signed-in user who still must complete MFA cannot access the account area
  // regardless of how they navigated here.
  if (mfaNeeded) {
    return (
      <Navigate
        to="/auth/mfa"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  // Admin accounts are completely exempt: no consent RPC, no consent screen and
  // no consent-related deletion option. Their existing admin routes and MFA
  // enrollment flow are untouched.
  if (!isAdmin) {
    const currentConsent =
      consentResult?.userId === session.user.id ? consentResult : null
    if (currentConsent && !currentConsent.ok) {
      return (
        <div className="page-section">
          <div className="container container--narrow">
            <div className="auth-card" role="alert">
              <h1 className="auth-card__title">تعذر التحقق من الموافقة</h1>
              <p className="auth-card__subtitle">
                {currentConsent.error ?? 'تعذر التحقق من الموافقة. حاول مرة أخرى.'}
              </p>
              <div className="auth-card__actions">
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => {
                    setConsentResult(null)
                    setConsentAttempt((attempt) => attempt + 1)
                  }}
                >
                  إعادة المحاولة
                </button>
              </div>
            </div>
          </div>
        </div>
      )
    }

    if (!currentConsent) {
      return (
        <div className="page-section">
          <div className="container">
            <p className="empty-state">جارٍ التحقق من الموافقة...</p>
          </div>
        </div>
      )
    }

    if (!currentConsent.status || !isConsentCurrent(currentConsent.status)) {
      return (
        <LegalConsentScreen
          onAccepted={(status) => {
            setConsentResult({
              userId: session.user.id,
              ok: true,
              status,
              error: null,
            })
          }}
          onRetry={() => {
            setConsentResult(null)
            setConsentAttempt((attempt) => attempt + 1)
          }}
        />
      )
    }
  }

  if (registrationComplete === null) {
    return (
      <div className="page-section">
        <div className="container">
          <p className="empty-state">جارٍ تحميل الحساب...</p>
        </div>
      </div>
    )
  }

  // Incomplete registration: only allow the overview page so the user can
  // complete required profile data (server-validated). Admins are exempt.
  if (!registrationComplete && location.pathname !== '/account') {
    return <Navigate to="/account" replace />
  }

  return (
    <div className="page-section">
      <div className="container">
        <div className="account-layout">
          <aside className="account-nav">
            <nav className="account-nav__list" aria-label="حسابي">
              <NavLink
                to="/account"
                end
                className={({ isActive }) =>
                  `account-nav__link${isActive ? ' account-nav__link--active' : ''}`
                }
              >
                نظرة عامة
              </NavLink>
              <NavLink
                to="/account/saved"
                className={({ isActive }) =>
                  `account-nav__link${isActive ? ' account-nav__link--active' : ''}`
                }
              >
                المقالات المحفوظة
              </NavLink>
              <NavLink
                to="/account/security"
                className={({ isActive }) =>
                  `account-nav__link${isActive ? ' account-nav__link--active' : ''}`
                }
              >
                الأمان
              </NavLink>
            </nav>
          </aside>
          <div className="account-content">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}
