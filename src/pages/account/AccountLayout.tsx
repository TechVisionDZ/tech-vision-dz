import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { NavLink } from 'react-router-dom'

// Guard for the public /account area. Any signed-in user (admin or normal) may
// manage their own account. Normal users are never routed to /admin here; that
// boundary is enforced separately by RequireAdmin. Guests are redirected to
// the login page.
export function AccountLayout() {
  const { loading, session } = useAuth()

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
