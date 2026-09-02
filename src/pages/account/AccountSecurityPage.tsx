import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  getUserMfaEnabled,
  getMfaFactors,
  enrollMfaTotp,
  verifyMfaChallenge,
  unenrollMfa,
  updatePassword,
} from '../../lib/user-auth'
import { isValidPassword } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'
import { resolveRedirectDestination } from '../../lib/auth-aal'

interface FactorRow {
  id: string
  factorType: string
  status: string
  createdAt: string
}

export function AccountSecurityPage() {
  usePageMeta({ title: 'الأمان', canonicalPath: '/account/security' })

  const location = useLocation()
  const navigate = useNavigate()

  // When RequireAdmin redirects an un-enrolled admin here, mfaRequired is set.
  // On successful enrollment the admin is returned to the original admin route;
  // regular account visits stay on the page as before.
  const requestState = location.state as
    | { from?: unknown; mfaRequired?: boolean }
    | null
  const forcedEnrollment = requestState?.mfaRequired === true
  const enrollmentSource = useMemo(
    () =>
      resolveRedirectDestination(
        location.state,
        new URLSearchParams(location.search),
        '/admin',
      ),
    [location.state, location.search],
  )

  const [mfaEnabled, setMfaEnabled] = useState(false)
  const [factors, setFactors] = useState<FactorRow[]>([])
  const [loadingMfa, setLoadingMfa] = useState(true)

  // password change
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [savingPass, setSavingPass] = useState(false)
  const [passMsg, setPassMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // mfa enroll
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [pendingFactorId, setPendingFactorId] = useState<string | null>(null)
  const [verifyCode, setVerifyCode] = useState('')
  const [mfaMsg, setMfaMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function fetchMfaState() {
    const [enabled, list] = await Promise.all([
      getUserMfaEnabled(),
      getMfaFactors(),
    ])
    return { enabled, list }
  }

  async function applyMfaState() {
    const { enabled, list } = await fetchMfaState()
    setMfaEnabled(enabled)
    setFactors(list)
    setLoadingMfa(false)
  }

  useEffect(() => {
    let active = true
    async function load() {
      const { enabled, list } = await fetchMfaState()
      if (!active) return
      setMfaEnabled(enabled)
      setFactors(list)
      setLoadingMfa(false)
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  async function handleChangePassword() {
    if (!isValidPassword(password)) {
      setPassMsg({ type: 'error', text: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' })
      return
    }
    if (password !== confirm) {
      setPassMsg({ type: 'error', text: 'كلمتا المرور غير متطابقتين.' })
      return
    }
    setSavingPass(true)
    setPassMsg(null)
    const result = await updatePassword(password)
    setSavingPass(false)
    if (result.ok) {
      setPassMsg({ type: 'success', text: 'تم تحديث كلمة المرور.' })
      setPassword('')
      setConfirm('')
    } else {
      setPassMsg({ type: 'error', text: result.error ?? 'تعذر تحديث كلمة المرور.' })
    }
  }

  async function handleStartEnroll() {
    setMfaMsg(null)
    const r = await enrollMfaTotp()
    if (r.error) {
      setMfaMsg({ type: 'error', text: r.error })
      return
    }
    setQrCode(r.qrCode)
    setSecret(r.secret)
    setPendingFactorId(r.factorId)
    setVerifyCode('')
  }

  async function handleConfirmEnroll() {
    if (!pendingFactorId) return
    if (!/^\d{6}$/.test(verifyCode.trim())) {
      setMfaMsg({ type: 'error', text: 'أدخل رمز التحقق المكوّن من 6 أرقام.' })
      return
    }
    setMfaMsg(null)
    const r = await verifyMfaChallenge(pendingFactorId, verifyCode.trim())
    if (!r.ok) {
      setMfaMsg({ type: 'error', text: r.error ?? 'تعذر التحقق.' })
      return
    }
    setQrCode(null)
    setSecret(null)
    setPendingFactorId(null)
    setVerifyCode('')
    await applyMfaState()
    setMfaMsg({ type: 'success', text: 'تم تفعيل المصادقة الثنائية.' })

    // Forced (admin) enrollment: return to the admin destination. RequireAdmin
    // re-evaluates the session AAL on arrival and sends the admin through the
    // MFA step-up challenge if AAL2 has not been reached yet.
    if (forcedEnrollment) {
      navigate(enrollmentSource, { replace: true })
    }
  }

  async function handleRevoke(id: string) {
    setMfaMsg(null)
    const r = await unenrollMfa(id)
    if (!r.ok) {
      setMfaMsg({ type: 'error', text: r.error ?? 'تعذر إزالة العامل.' })
      return
    }
    await applyMfaState()
    setMfaMsg({ type: 'success', text: 'تمت إزالة المصادقة الثنائية.' })
  }

  const verifiedFactors = factors.filter((f) => f.status === 'verified')

  return (
    <div>
      <h1 className="account-title">الأمان</h1>

      <section className="account-card">
        <h2 className="account-card__title">تغيير كلمة المرور</h2>
        <label className="auth-field">
          <span className="auth-field__label">كلمة المرور الجديدة</span>
          <input
            type="password"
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
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="auth-field__input"
            dir="ltr"
          />
        </label>
        {passMsg && (
          <p
            className={`auth-form__message auth-form__message--${passMsg.type}`}
            role={passMsg.type === 'error' ? 'alert' : 'status'}
          >
            {passMsg.text}
          </p>
        )}
        <div className="account-card__actions">
          <button
            type="button"
            className="button button--primary auth-form__submit"
            onClick={() => void handleChangePassword()}
            disabled={savingPass}
          >
            {savingPass ? 'جاري الحفظ...' : 'تحديث كلمة المرور'}
          </button>
        </div>
      </section>

      <section className="account-card">
        <h2 className="account-card__title">المصادقة الثنائية (MFA)</h2>

        {forcedEnrollment && (
          <p
            className="auth-form__message auth-form__message--warning"
            role="alert"
          >
            تفعيل المصادقة الثنائية (MFA) مطلوب للوصول إلى لوحة الإدارة.
          </p>
        )}

        {loadingMfa ? (
          <p className="empty-state">جاري التحميل...</p>
        ) : (
          <>
            {mfaMsg && (
              <p
                className={`auth-form__message auth-form__message--${mfaMsg.type}`}
                role={mfaMsg.type === 'error' ? 'alert' : 'status'}
              >
                {mfaMsg.text}
              </p>
            )}

            {mfaEnabled ? (
              <>
                <p className="account-note">
                  المصادقة الثنائية مفعّلة على حسابك.
                </p>
                <ul className="saved-list">
                  {verifiedFactors.map((f) => (
                    <li key={f.id} className="saved-item saved-item--static">
                      <span className="saved-item__title">
                        تطبيق مصادقة (TOTP) — مفعّل
                      </span>
                      <button
                        type="button"
                        className="button button--ghost button--sm"
                        onClick={() => void handleRevoke(f.id)}
                      >
                        إلغاء التفعيل
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : pendingFactorId ? (
              <div className="mfa-enroll">
                {qrCode ? (
                  <img
                    className="mfa-enroll__qr"
                    src={qrCode}
                    alt="رمز الاستجابة السريعة للمصادقة الثنائية"
                  />
                ) : (
                  secret && (
                    <p className="account-note" dir="ltr">
                      المفتاح السري: {secret}
                    </p>
                  )
                )}
                <p className="account-note">
                  امسح رمز QR بتطبيق المصادقة، ثم أدخل الرمز المولّد للتحقق.
                </p>
                <label className="auth-field">
                  <span className="auth-field__label">رمز التحقق</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    className="auth-field__input"
                    dir="ltr"
                  />
                </label>
                <button
                  type="button"
                  className="button button--primary auth-form__submit"
                  onClick={() => void handleConfirmEnroll()}
                >
                  تأكيد التفعيل
                </button>
              </div>
            ) : (
              <>
                <p className="account-note">
                  فعّل المصادقة الثنائية عبر تطبيق مصادقة (مثل Google
                  Authenticator أو Authy) لزيادة أمان حسابك.
                </p>
                <button
                  type="button"
                  className="button button--primary auth-form__submit"
                  onClick={() => void handleStartEnroll()}
                >
                  تفعيل المصادقة الثنائية
                </button>
              </>
            )}
          </>
        )}
      </section>
    </div>
  )
}
