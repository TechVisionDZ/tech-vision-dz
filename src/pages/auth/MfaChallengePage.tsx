import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { verifyLoginMfaCode } from '../../lib/user-auth'
import { resolveRedirectDestination } from '../../lib/auth-aal'
import { usePageMeta } from '../../lib/usePageMeta'

export function MfaChallengePage() {
  usePageMeta({ title: 'التحقق بخطوتين', canonicalPath: '/auth/mfa' })
  const { loading, session, mfaNeeded, aal, nextAal, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const destination = useMemo(
    () =>
      resolveRedirectDestination(
        location.state,
        new URLSearchParams(location.search),
        '/account',
      ),
    [location.state, location.search],
  )

  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [canceled, setCanceled] = useState(false)

  // If the session reached AAL2 (or no MFA is required), nothing to do here.
  // Do not redirect until AAL is resolved to avoid a transient flash when the
  // page loads before the async getAuthenticatorAssuranceLevel completes.
  useEffect(() => {
    if (loading) return
    if (!session) return
    if (aal === null || nextAal === null) return
    if (!mfaNeeded) {
      navigate(destination, { replace: true })
    }
  }, [loading, session, mfaNeeded, aal, nextAal, destination, navigate])

  if (loading) {
    return (
      <div className="page-section">
        <div className="container container--narrow">
          <p className="empty-state">جاري التحقق من الجلسة...</p>
        </div>
      </div>
    )
  }

  // Signed out: must log in first.
  if (!session) {
    return <Navigate to="/auth/login" state={{ from: destination }} replace />
  }

  // The AAL check is still resolving; show a brief loading state instead of the
  // form so we never flash a challenge (or redirect) based on stale AAL.
  if (aal === null || nextAal === null) {
    return (
      <div className="page-section">
        <div className="container container--narrow">
          <p className="empty-state">جاري التحقق من الأمان...</p>
        </div>
      </div>
    )
  }

  if (canceled) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const cleaned = code.trim()
    if (!/^\d{6}$/.test(cleaned)) {
      setError('أدخل رمز التحقق المكوّن من 6 أرقام.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const result = await verifyLoginMfaCode(cleaned)
      if (!result.ok) {
        // Invalid code, expired challenge, or network error.
        setError(result.error ?? 'رمز التحقق غير صحيح.')
        return
      }
      // Session promoted to AAL2 by Supabase. The layout guard + effect will
      // redirect to the destination; take the user there explicitly as well.
      navigate(destination, { replace: true })
    } catch {
      setError('حدث خطأ أثناء التحقق. حاول مرة أخرى.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-section">
      <div className="container container--narrow">
        <div className="auth-card">
          <h1 className="auth-card__title">التحقق بخطوتين</h1>
          <p className="auth-card__subtitle">
            أدرج الرمز من تطبيق المصادقة التابع لحسابك لإكمال تسجيل الدخول.
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="auth-field">
              <span className="auth-field__label">رمز التحقق (6 أرقام)</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="auth-field__input"
                dir="ltr"
                autoFocus
              />
            </label>

            {error && <p className="auth-form__error">{error}</p>}

            <button
              type="submit"
              className="button button--primary auth-form__submit"
              disabled={submitting}
            >
              {submitting ? 'جاري التحقق...' : 'تأكيد الرمز'}
            </button>
          </form>

          <div className="auth-card__actions">
            <button
              type="button"
              className="button button--ghost auth-form__submit"
              onClick={() => setCanceled(true)}
            >
              إلغاء
            </button>
            <button
              type="button"
              className="button button--ghost auth-form__submit"
              onClick={() => {
                void signOut().then(() => navigate('/auth/login'))
              }}
            >
              تسجيل الخروج والمحاولة من جديد
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
