import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { UnauthorizedPage } from '../pages/UnauthorizedPage'

// Gate for the admin area. Three independent requirements, applied in order:
//
//   1. An authenticated session is required.
//   2. Admin authorization (is_admin) is required — a normal user can NEVER
//      reach /admin, even at AAL2.
//   3. If the admin has an MFA factor enrolled (nextAal === 'aal2') the session
//      must have reached AAL2, otherwise they are sent to the MFA challenge.
//
// This preserves admin authorization as its own check and implements MFA in a
// staged, safe way: only admins who have already enrolled+verified a factor are
// forced to complete MFA. An admin with no enrolled MFA keeps working at AAL1,
// so existing admins are never locked out before they can enroll.
//
// Until the AAL check resolves (the initial async getAuthenticatorAssuranceLevel
// call after login), the guard shows a loading state rather than either
// rendering children or redirecting. This eliminates any transient permission
// window between sign-in and AAL resolution.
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

  // Admin has enrolled MFA: the session must be at AAL2. Direct navigation to
  // /admin (or any sub-route) cannot bypass this because it is derived from the
  // Supabase Auth session assurance level, not a client flag.
  if (nextAal === 'aal2' && aal !== 'aal2') {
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
