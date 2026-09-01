import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { updatePassword } from '../../lib/user-auth'
import { isValidPassword } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'

export function RecoverPage() {
  usePageMeta({ title: 'تعيين كلمة المرور', canonicalPath: '/account/recover' })
  const { loading, session } = useAuth()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  // The reset link (recovery flow) signs the user in with a recovery session.
  // Anonymous visitors reaching this page directly are redirected to login.
  if (!loading && !session) {
    return <Navigate to="/auth/login" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!isValidPassword(password)) {
      setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل.')
      return
    }
    if (password !== confirm) {
      setError('كلمتا المرور غير متطابقتين.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const result = await updatePassword(password)
      if (!result.ok) {
        setError(result.error ?? 'تعذر تحديث كلمة المرور.')
        return
      }
      setDone(true)
      navigate('/account', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-section">
      <div className="container container--narrow">
        <div className="auth-card">
          <h1 className="auth-card__title">تعيين كلمة مرور جديدة</h1>
          {done ? (
            <p className="auth-card__subtitle">
              تم تحديث كلمة المرور بنجاح.
            </p>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-field">
                <span className="auth-field__label">كلمة المرور الجديدة</span>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-field__input"
                  dir="ltr"
                />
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
              {error && <p className="auth-form__error">{error}</p>}
              <button
                type="submit"
                className="button button--primary auth-form__submit"
                disabled={submitting}
              >
                {submitting ? 'جاري الحفظ...' : 'حفظ كلمة المرور'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
