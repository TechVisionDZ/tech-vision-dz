import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { UnauthorizedPage } from '../pages/UnauthorizedPage'

// Gate for the admin area. Three independent requirements, applied in order:
//
//   1. An authenticated session is required.
//   2. Admin authorization (is_admin) is required — a normal user can NEVER
//      reach /admin, even at AAL2.
//   3. Mandatory MFA: an admin MUST have a verified MFA factor enrolled AND the
//      current session must be at AAL2 before the CMS is reachable.
//
//      - No factor enrolled (nextAal === 'aal1'): redirected to the existing
//        /account/security MFA enrollment flow. That route is not MFA-gated for
//        un-enrolled users, so there is no lockout or redirect loop.
//      - Factor enrolled but session at AAL1: redirected to the MFA step-up
//        challenge (/auth/mfa), which promotes the session to AAL2.
//
// The AAL comes from Supabase Auth (getAuthenticatorAssuranceLevel), never from
// a client flag, so direct navigation to /admin cannot bypass the gate. Until
// the AAL check resolves (the initial async call after login), the guard shows
// a loading state rather than either rendering children or redirecting, which
// eliminates any transient permission window between sign-in and AAL resolution.
export function RequireAdmin() {
  const { loading, session, isAdmin, nextAal, aal } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="admin-loading">
        <span className="admin-loading__spinner" aria-hidden="true" />
        <p>جاري التحقق من الجلسة...</p>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />
  }

  if (!isAdmin) {
    return <UnauthorizedPage />
  }

  // AAL is set once the provider completes its async getAuthenticatorAssuranceLevel
  // call; show a spinner until it is resolved rather than letting a session-only
  // check through and possibly showing a bypass flash.
  if (nextAal === null || aal === null) {
    return (
      <div className="admin-loading">
        <span className="admin-loading__spinner" aria-hidden="true" />
        <p>جاري التحقق من الأمان...</p>
      </div>
    )
  }

  // An admin without a verified MFA factor must enroll before using the CMS.
  // The /account/security page hosts the existing TOTP enrollment flow and is
  // reachable at AAL1, so an un-enrolled admin is never locked out or caught in
  // a redirect loop. The original admin destination is preserved so the admin is
  // returned there once MFA is satisfied and RequireAdmin re-evaluates on entry.
  if (nextAal === 'aal1') {
    return (
      <Navigate
        to="/account/security"
        replace
        state={{
          from: location.pathname + location.search,
          mfaRequired: true,
        }}
      />
    )
  }

  // Admin has enrolled MFA: the session must be at AAL2. Direct navigation to
  // /admin (or any sub-route) cannot bypass this because it is derived from the
  // Supabase Auth session assurance level, not a client flag.
  if (aal !== 'aal2') {
    return (
      <Navigate
        to="/auth/mfa"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  return <Outlet />
}
