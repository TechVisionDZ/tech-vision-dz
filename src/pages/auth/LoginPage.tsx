import { useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { resolveLoginDestination, resolveRedirectDestination } from '../../lib/auth-aal'
import {
  loginUser,
  resendConfirmationEmail,
  signInWithGoogle,
  signInWithPasskey,
} from '../../lib/user-auth'
import { validateLogin } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'
import type { SocialProvider } from '../../lib/user-auth'
import { toArabicAuthError } from '../../lib/auth-error-messages'

export function LoginPage() {
  usePageMeta({ title: 'تسجيل الدخول', robots: 'noindex,follow' })
  const { loading, session, isAdmin, aal, nextAal } = useAuth()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [socialPending, setSocialPending] = useState<SocialProvider | null>(null)
  const [passkeyPending, setPasskeyPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendOk, setResendOk] = useState(false)

  const from = useMemo(
    () =>
      resolveRedirectDestination(
        location.state,
        new URLSearchParams(location.search),
        resolveLoginDestination(isAdmin),
      ),
    [location.state, location.search, isAdmin],
  )

  if (!loading && session && aal !== null && nextAal !== null) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting || socialPending !== null || passkeyPending) {
      return
    }
    const validation = validateLogin({ email, password })
    if (!validation.ok) {
      setError(validation.error ?? 'يرجى التحقق من البيانات.')
      return
    }
    setError(null)
    setUnconfirmed(false)
    setResendOk(false)
    setSubmitting(true)
    try {
      const result = await loginUser(email, password)
      if (!result.ok) {
        setError(toArabicAuthError(result.error) ?? 'تعذر تسجيل الدخول.')
        // Unconfirmed accounts are a dead end without a way to resend, so
        // offer it inline when the provider reports that exact state.
        setUnconfirmed(/email not confirmed/i.test(result.error ?? ''))
        return
      }
      // No explicit navigation here: once the session, isAdmin and AAL settle
      // in the auth context, the <Navigate> above routes the user to /admin
      // (admins), /account (regular users), through /auth/mfa when MFA is
      // enrolled, or back to the requested safe `from` destination.
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResendConfirmation() {
    if (resending || !email.trim()) {
      return
    }
    setResending(true)
    try {
      const result = await resendConfirmationEmail(email.trim())
      setResendOk(result.ok)
      setError(
        result.ok
          ? null
          : (toArabicAuthError(result.error) ?? 'تعذر إعادة الإرسال.'),
      )
    } finally {
      setResending(false)
    }
  }

  async function handleSocial() {
    setError(null)
    setSocialPending('google')
    try {
      const result = await signInWithGoogle()
      if (result.error) {
        // Provider not yet configured, a network failure, or the user
        // cancelled. We never surface internal Supabase/provider details or any
        // tokens — only a concise, Arabic-friendly message.
        setError('تعذر الاتصال بمزوّد تسجيل الدخول. حاول مرة أخرى لاحقاً.')
        return
      }
      // On success signInWithOAuth redirects the browser to the provider, so
      // no navigation is needed here. Session handling then takes over on the
      // way back.
    } catch {
      setError('تعذر بدء تسجيل الدخول. حاول مرة أخرى لاحقاً.')
    } finally {
      setSocialPending(null)
    }
  }

  async function handlePasskey() {
    if (passkeyPending || submitting || socialPending !== null) {
      return
    }
    setError(null)
    setPasskeyPending(true)
    try {
      const result = await signInWithPasskey()
      if (!result.ok) {
        setError(
          toArabicAuthError(result.error) ?? 'تعذر تسجيل الدخول بمفتاح المرور.',
        )
      }
      // On success the SDK updates the standard Supabase session. The auth
      // context and existing redirect/MFA guards then handle navigation.
    } finally {
      setPasskeyPending(false)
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

            {error && (
              <p className="auth-form__error" role="alert">
                {error}
              </p>
            )}

            {unconfirmed && (
              <p className="auth-form__aux">
                حسابك يحتاج إلى تأكيد البريد.{" "}
                <button
                  type="button"
                  className="auth-form__aux-link"
                  onClick={() => void handleResendConfirmation()}
                  disabled={resending}
                  aria-busy={resending}
                >
                  {resending
                    ? 'جاري إرسال رابط التأكيد...'
                    : 'أعد إرسال رابط التأكيد'}
                </button>
              </p>
            )}

            {resendOk && (
              <p
                className="auth-form__message auth-form__message--success"
                role="status"
              >
                تم إرسال رابط التأكيد إلى بريدك الإلكتروني.
              </p>
            )}

            <button
              type="submit"
              className="button button--primary auth-form__submit"
              disabled={submitting || socialPending !== null || passkeyPending}
              aria-busy={submitting}
            >
              {submitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>

          <div className="auth-card__divider">
            <span>أو</span>
          </div>

          <div className="auth-card__actions">
            <button
              type="button"
              className="button button--secondary auth-social"
              onClick={() => void handleSocial()}
              disabled={socialPending !== null || submitting || passkeyPending}
              aria-busy={socialPending !== null}
            >
              <svg className="auth-social__icon" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a11.98 11.98 0 0 0 0 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
                />
              </svg>
              {socialPending === 'google'
                ? 'جاري التوجيه إلى Google...'
                : 'المتابعة باستخدام Google'}
            </button>
            <button
              type="button"
              className="button button--secondary auth-social"
              onClick={() => void handlePasskey()}
              disabled={passkeyPending || submitting || socialPending !== null}
              aria-busy={passkeyPending}
            >
              {passkeyPending
                ? 'جاري التحقق بمفتاح المرور...'
                : 'تسجيل الدخول باستخدام مفتاح المرور'}
            </button>
          </div>

          <p className="auth-card__alt">
            <Link to="/auth/forgot">نسيت كلمة المرور؟</Link>
          </p>
          <p className="auth-card__switch">
            ليس لديك حساب؟{' '}
            <Link to="/auth/register" state={{ from }}>
              أنشئ حساباً
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
