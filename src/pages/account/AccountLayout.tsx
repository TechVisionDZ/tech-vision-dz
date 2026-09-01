import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { NavLink } from 'react-router-dom'

// Guard for the public /account area. Any signed-in user (admin or normal) may
// manage their own account. Normal users are never routed to /admin here; that
// boundary is enforced separately by RequireAdmin. Guests are redirected to
// the login page, and a session that has not yet completed MFA (mfaNeeded) is
// sent to the MFA challenge before this area is shown. This prevents bypassing
// MFA by navigating directly to /account, /account/saved, or /account/security.
export function AccountLayout() {
  const { loading, session, mfaNeeded, aal, nextAal } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="page-section">
        <div className="container">
          <p className="empty-state">جاري تحميل الحساب...</p>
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
          <p className="empty-state">جاري التحقق من الأمان...</p>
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
