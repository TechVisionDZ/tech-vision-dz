import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { UnauthorizedPage } from '../pages/UnauthorizedPage'

export function RequireAdmin() {
  const { loading, session, isAdmin } = useAuth()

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

  return <Outlet />
}
