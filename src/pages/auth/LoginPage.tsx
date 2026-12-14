import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { resolveLoginDestination, resolveRedirectDestination } from '../../lib/auth-aal'
import { loginUser, resendConfirmationEmail, signInWithPasskey } from '../../lib/user-auth'
import { validateLogin } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'
import type { SocialProvider } from '../../lib/user-auth'
import { toArabicAuthError } from '../../lib/auth-error-messages'
import { SocialAuthButtons } from '../../components/SocialAuthButtons'

const OAUTH_CALLBACK_ERROR =
  'تعذر إكمال تسجيل الدخول عبر المزوّد. يمكنك المحاولة مرة أخرى.'

const CALLBACK_ERROR_PARAMS = [
  'error',
  'error_code',
  'error_description',
  'error_uri',
] as const

// supabase-js defaults to the implicit flow, so a denied or cancelled OAuth
// callback may arrive either as a query string or as a URL fragment. Both are
// checked; a successful implicit callback carries tokens instead, which this
// helper deliberately ignores.
function hasOAuthCallbackError(search: string, hash: string): boolean {
  if (new URLSearchParams(search).has('error')) {
    return true
  }
  return new URLSearchParams(hash.replace(/^#/, '')).has('error')
}

export function LoginPage() {
  usePageMeta({ title: 'تسجيل الدخول', robots: 'noindex,follow' })
  const { loading, session, isAdmin, aal, nextAal } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [socialPending, setSocialPending] = useState<SocialProvider | null>(null)
  const [passkeyPending, setPasskeyPending] = useState(false)
  const [error, setError] = useState<string | null>(() =>
    hasOAuthCallbackError(location.search, location.hash)
      ? OAUTH_CALLBACK_ERROR
      : null,
  )
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendOk, setResendOk] = useState(false)

  // Supabase appends `error`/`error_description` when a provider denies or the
  // user cancels the OAuth flow. The message itself is seeded during the first
  // render; this effect only removes the parameters (from either the query
  // string or the fragment) so a refresh does not repeat it.
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const fragment = new URLSearchParams(location.hash.replace(/^#/, ''))
    const queryHasError = params.has('error')
    const hashHasError = fragment.has('error')
    if (!queryHasError && !hashHasError) {
      return
    }
    for (const name of CALLBACK_ERROR_PARAMS) {
      params.delete(name)
      fragment.delete(name)
    }
    const search = params.toString()
    const hash = hashHasError
      ? fragment.toString()
        ? `#${fragment.toString()}`
        : ''
      : location.hash
    navigate(
      { pathname: location.pathname, search: search ? `?${search}` : '', hash },
      { replace: true },
    )
  }, [location.pathname, location.search, location.hash, navigate])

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

          <SocialAuthButtons
            disabled={submitting || passkeyPending}
            onError={(message) => setError(message || null)}
            onPendingChange={setSocialPending}
          />

          <div className="auth-card__actions">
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
