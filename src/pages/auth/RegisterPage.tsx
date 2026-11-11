import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { resolveRedirectDestination } from '../../lib/auth-aal'
import { registerUser, resendConfirmationEmail } from '../../lib/user-auth'
import { validateSignUp } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'
import { toArabicAuthError } from '../../lib/auth-error-messages'

export function RegisterPage() {
  usePageMeta({ title: 'إنشاء حساب', robots: 'noindex,follow' })
  const { loading, session } = useAuth()
  const location = useLocation()

  const from = resolveRedirectDestination(
    location.state,
    new URLSearchParams(location.search),
    '/account',
  )

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [requiresConfirmation, setRequiresConfirmation] = useState(false)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)

  if (!loading && session) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) {
      return
    }
    const validation = validateSignUp({
      displayName,
      email,
      password,
      confirm,
    })
    if (!validation.ok) {
      setError(validation.error)
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const result = await registerUser({
        email: validation.email,
        password: validation.password,
        displayName: validation.displayName,
      })
      if (!result.ok) {
        setError(toArabicAuthError(result.error) ?? 'تعذر إنشاء الحساب.')
        return
      }
      // Whether or not email confirmation is required, show the confirmation
      // guidance. If the project is configured without confirmation this is
      // still accurate and harmless.
      setRequiresConfirmation(true)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    if (!email.trim() || resending) {
      return
    }
    setResending(true)
    setResent(false)
    try {
      const result = await resendConfirmationEmail(email)
      setResent(result.ok)
      setError(
        result.ok
          ? null
          : (toArabicAuthError(result.error) ?? 'تعذر إعادة الإرسال.'),
      )
    } finally {
      setResending(false)
    }
  }

  if (requiresConfirmation) {
    return (
      <div className="page-section">
        <div className="container container--narrow">
          <div className="auth-card">
            <h1 className="auth-card__title">تحقق من بريدك الإلكتروني</h1>
            <p className="auth-card__subtitle">
              أرسلنا رسالة تأكيد إلى {email}. يرجى فتح الرابط الموجود في
              الرسالة لتفعيل حسابك، ثم سجّل الدخول.
            </p>
            {resent && (
              <p
                className="auth-form__message auth-form__message--success"
                role="status"
              >
                تم إرسال رسالة التأكيد مرة أخرى.
              </p>
            )}
            {error && (
              <p className="auth-form__error" role="alert">
                {error}
              </p>
            )}
            <div className="auth-card__actions">
              <button
                type="button"
                className="button button--secondary auth-form__submit"
                onClick={() => void handleResend()}
                disabled={resending}
                aria-busy={resending}
              >
                {resending ? 'جاري الإرسال...' : 'إعادة إرسال رسالة التأكيد'}
              </button>
              <Link className="button button--primary" to="/auth/login">
                تسجيل الدخول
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
          <h1 className="auth-card__title">إنشاء حساب</h1>
          <p className="auth-card__subtitle">
            يمكنك التعليق على المقالات وحفظها بعد إنشاء حسابك.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} aria-busy={submitting}>
            <label className="auth-field">
              <span className="auth-field__label">الاسم الظاهر (اختياري)</span>
              <input
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="auth-field__input"
              />
            </label>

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
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-field__input"
                dir="ltr"
              />
              <span className="auth-field__hint">8 أحرف على الأقل.</span>
            </label>

            <label className="auth-field">
              <span className="auth-field__label">تأكيد كلمة المرور</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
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
              {submitting ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}
            </button>
          </form>

          <p className="auth-card__switch">
            لديك حساب بالفعل؟ <Link to="/auth/login">سجّل الدخول</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
