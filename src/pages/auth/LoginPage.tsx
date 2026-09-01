import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { loginUser } from '../../lib/user-auth'
import { validateLogin } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'

export function LoginPage() {
  usePageMeta({ title: 'تسجيل الدخول', canonicalPath: '/auth/login' })
  const { loading, session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const from = (location.state as { from?: string } | null)?.from ?? '/account'

  if (!loading && session) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const validation = validateLogin({ email, password })
    if (!validation.ok) {
      setError(validation.error ?? 'يرجى التحقق من البيانات.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const result = await loginUser(email, password)
      if (!result.ok) {
        setError(result.error ?? 'تعذر تسجيل الدخول.')
        return
      }
      navigate(from, { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-section">
      <div className="container container--narrow">
        <div className="auth-card">
          <h1 className="auth-card__title">تسجيل الدخول</h1>
          <p className="auth-card__subtitle">
            سجّل الدخول للتعليق على المقالات وحفظ ما يعجبك.
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="auth-field">
              <span className="auth-field__label">البريد الإلكتروني</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="auth-field__input"
                dir="ltr"
              />
            </label>

            <label className="auth-field">
              <span className="auth-field__label">كلمة المرور</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-field__input"
                dir="ltr"
              />
            </label>

            {error && <p className="auth-form__error">{error}</p>}

            <button
              type="submit"
              className="button button--primary auth-form__submit"
              disabled={submitting}
            >
              {submitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>

          <p className="auth-card__alt">
            <Link to="/auth/forgot">نسيت كلمة المرور؟</Link>
          </p>
          <p className="auth-card__switch">
            ليس لديك حساب؟ <Link to="/auth/register">أنشئ حساباً</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
