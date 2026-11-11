import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { requestPasswordReset } from '../../lib/user-auth'
import { validateResetRequest } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'

export function ForgotPage() {
  usePageMeta({ title: 'استعادة كلمة المرور', robots: 'noindex,follow' })
  const { loading, session } = useAuth()

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!loading && session) {
    return <Navigate to="/account" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) {
      return
    }
    const validation = validateResetRequest({ email })
    if (!validation.ok) {
      setError(validation.error ?? 'يرجى التحقق من البيانات.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      // Deliberately report success even when the provider rejects the request
      // (unknown email, throttling) to avoid an account-enumeration signal.
      await requestPasswordReset(email)
      setSuccess(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="page-section">
        <div className="container container--narrow">
          <div className="auth-card">
            <h1 className="auth-card__title">تم إرسال رابط الاستعادة</h1>
            <p className="auth-card__subtitle">
              إذا كان البريد الإلكتروني مسجلاً لدينا، ستصلك رسالة تحتوي على
              رابط لإعادة تعيين كلمة المرور.
            </p>
            <div className="auth-card__actions">
              <Link className="button button--primary" to="/auth/login">
                العودة لتسجيل الدخول
              </Link>
              <Link className="button button--ghost" to="/auth/forgot">
                إرسال رابط جديد
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-section">
      <div className="container container--narrow">
        <div className="auth-card">
          <h1 className="auth-card__title">استعادة كلمة المرور</h1>
          <p className="auth-card__subtitle">
            أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} aria-busy={submitting}>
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

            {error && (
              <p className="auth-form__error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="button button--primary auth-form__submit"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? 'جاري الإرسال...' : 'إرسال رابط الاستعادة'}
            </button>
          </form>

          <p className="auth-card__switch">
            <Link to="/auth/login">العودة لتسجيل الدخول</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
