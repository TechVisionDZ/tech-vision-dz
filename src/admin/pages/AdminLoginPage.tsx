import '../admin.css'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase/client'
import { useAuth } from '../lib/auth'
import { resolveLoginDestination } from '../../lib/auth-aal'
import { toArabicAuthError } from '../../lib/auth-error-messages'
import { usePageMeta } from '../../lib/usePageMeta'

export function AdminLoginPage() {
  const { loading, session, isAdmin, signIn } = useAuth()
  const navigate = useNavigate()
  usePageMeta({ title: 'تسجيل الدخول | لوحة التحكم', robots: 'noindex,follow' })

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Route a signed-in visitor to their own area: admins to the CMS (/admin,
  // where RequireAdmin enforces mandatory MFA), everyone else to their account.
  // A normal user who lands here is never shown an admin 403 dead-end; they are
  // redirected to the normal user destination instead.
  if (!loading && session) {
    return <Navigate to={resolveLoginDestination(isAdmin)} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const { error: signInError } = await signIn(email, password)
      if (signInError) {
        // Same translation the public login form uses: the provider's raw text
        // ("Invalid login credentials", rate-limit wording, …) is not shown
        // verbatim, so the CMS never surfaces internal auth wording.
        setError(toArabicAuthError(signInError) ?? 'تعذر تسجيل الدخول.')
        return
      }
      const { data, error: rpcError } = await supabase.rpc('is_admin')
      if (rpcError) {
        setError('تعذر التحقق من الصلاحيات. حاول مرة أخرى.')
        return
      }
      navigate(resolveLoginDestination(data === true), { replace: true })
    } finally {
      setSubmitting(false)
    }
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
