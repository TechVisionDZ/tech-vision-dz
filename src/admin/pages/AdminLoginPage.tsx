import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase/client'
import { useAuth } from '../lib/auth'

export function AdminLoginPage() {
  const { loading, session, isAdmin, signIn, signOut } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loginIsAdmin, setLoginIsAdmin] = useState<boolean | null>(null)

  if (!loading && session && isAdmin) {
    return <Navigate to="/admin" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const { error: signInError } = await signIn(email, password)
      if (signInError) {
        setError(signInError)
        return
      }
      const { data, error: rpcError } = await supabase.rpc('is_admin')
      if (rpcError) {
        setError('تعذر التحقق من الصلاحيات. حاول مرة أخرى.')
        return
      }
      setLoginIsAdmin(data === true)
      if (data === true) {
        navigate('/admin', { replace: true })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const showUnauthorized =
    (loginIsAdmin === false || (!loading && session && !isAdmin)) &&
    session

  if (showUnauthorized) {
    return (
      <div className="admin-auth">
        <div className="admin-auth__card admin-unauthorized">
          <p className="admin-unauthorized__code">403</p>
          <h1>غير مصرح لك بالدخول</h1>
          <p className="admin-unauthorized__message">
            تم تسجيل الدخول بنجاح، لكن هذا الحساب لا يملك صلاحيات الإدارة.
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
      </div>
    )
  }

  return (
    <div className="admin-auth">
      <div className="admin-auth__card">
        <h1 className="admin-auth__title">لوحة التحكم</h1>
        <p className="admin-auth__subtitle">TECH VISION DZ — تسجيل دخول المشرف</p>

        <form className="admin-form" onSubmit={handleSubmit}>
          <label className="admin-form__field">
            <span className="admin-form__label">البريد الإلكتروني</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="admin-form__input"
              dir="ltr"
            />
          </label>

          <label className="admin-form__field">
            <span className="admin-form__label">كلمة المرور</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="admin-form__input"
              dir="ltr"
            />
          </label>

          {error && <p className="admin-form__error">{error}</p>}

          <button
            type="submit"
            className="admin-btn admin-btn--primary admin-btn--block"
            disabled={submitting}
          >
            {submitting ? 'جاري التسجيل...' : 'تسجيل الدخول'}
          </button>
        </form>

        {loading && <p className="admin-auth__hint">جاري تحميل الجلسة...</p>}
      </div>
    </div>
  )
}
