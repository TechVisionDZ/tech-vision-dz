import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function UnauthorizedPage() {
  const { signOut } = useAuth()

  return (
    <div className="admin-unauthorized">
      <p className="admin-unauthorized__code">403</p>
      <h1>غير مصرح لك بالدخول</h1>
      <p className="admin-unauthorized__message">
        حسابك لا يملك صلاحيات الإدارة للوصول إلى لوحة التحكم.
      </p>
      <div className="admin-unauthorized__actions">
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={() => void signOut()}
        >
          تسجيل الخروج
        </button>
        <Link to="/" className="admin-btn admin-btn--secondary">
          العودة إلى الموقع
        </Link>
      </div>
    </div>
  )
}
