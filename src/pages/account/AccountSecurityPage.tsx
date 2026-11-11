import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  getUserMfaEnabled,
  getMfaFactors,
  enrollMfaTotp,
  verifyMfaChallenge,
  unenrollMfa,
  updatePassword,
  getUserPasskeys,
  registerUserPasskey,
  renameUserPasskey,
  deleteUserPasskey,
  type UserPasskey,
} from '../../lib/user-auth'
import { isValidPassword } from '../../lib/user-auth-utils'
import { usePageMeta } from '../../lib/usePageMeta'
import { resolveRedirectDestination } from '../../lib/auth-aal'
import { toArabicAuthError } from '../../lib/auth-error-messages'

interface FactorRow {
  id: string
  factorType: string
  status: string
  createdAt: string
}

export function AccountSecurityPage() {
  usePageMeta({ title: 'الأمان', robots: 'noindex,follow' })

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

  const [passkeys, setPasskeys] = useState<UserPasskey[]>([])
  const [passkeyNames, setPasskeyNames] = useState<Record<string, string>>({})
  const [loadingPasskeys, setLoadingPasskeys] = useState(true)
  const [passkeyLoadError, setPasskeyLoadError] = useState(false)
  const [addingPasskey, setAddingPasskey] = useState(false)
  const [newPasskeyName, setNewPasskeyName] = useState('')
  const [savingPasskeyId, setSavingPasskeyId] = useState<string | null>(null)
  const [deletingPasskeyId, setDeletingPasskeyId] = useState<string | null>(null)
  const [confirmDeletePasskeyId, setConfirmDeletePasskeyId] = useState<string | null>(null)
  const [passkeyMsg, setPasskeyMsg] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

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

  async function refreshPasskeys(): Promise<boolean> {
    const result = await getUserPasskeys()
    if (result.error) {
      setPasskeyLoadError(true)
      setPasskeyMsg({ type: 'error', text: result.error })
      return false
    }
    setPasskeyLoadError(false)
    setPasskeys(result.passkeys)
    setPasskeyNames(
      Object.fromEntries(
        result.passkeys.map((passkey) => [
          passkey.id,
          passkey.friendlyName ?? '',
        ]),
      ),
    )
    return true
  }

  useEffect(() => {
    let active = true
    async function load() {
      const [mfaState, passkeyState] = await Promise.all([
        fetchMfaState(),
        getUserPasskeys(),
      ])
      if (!active) return
      setMfaEnabled(mfaState.enabled)
      setFactors(mfaState.list)
      setLoadingMfa(false)
      setPasskeys(passkeyState.passkeys)
      setPasskeyLoadError(passkeyState.error !== null)
      setPasskeyNames(
        Object.fromEntries(
          passkeyState.passkeys.map((passkey) => [
            passkey.id,
            passkey.friendlyName ?? '',
          ]),
        ),
      )
      if (passkeyState.error) {
        setPasskeyMsg({ type: 'error', text: passkeyState.error })
      }
      setLoadingPasskeys(false)
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  async function handleAddPasskey() {
    setAddingPasskey(true)
    setPasskeyMsg(null)
    const result = await registerUserPasskey(newPasskeyName)
    if (!result.ok) {
      setPasskeyMsg({
        type: 'error',
        text: result.error ?? 'تعذر إضافة مفتاح المرور.',
      })
      setAddingPasskey(false)
      return
    }
    setNewPasskeyName('')
    const refreshed = await refreshPasskeys()
    if (refreshed) {
      setPasskeyMsg({
        type: 'success',
        text: result.message ?? 'تمت إضافة مفتاح المرور.',
      })
    }
    setAddingPasskey(false)
  }

  async function handleRenamePasskey(passkeyId: string) {
    setSavingPasskeyId(passkeyId)
    setPasskeyMsg(null)
    const result = await renameUserPasskey(
      passkeyId,
      passkeyNames[passkeyId] ?? '',
    )
    if (!result.ok) {
      setPasskeyMsg({
        type: 'error',
        text: result.error ?? 'تعذر تحديث اسم مفتاح المرور.',
      })
      setSavingPasskeyId(null)
      return
    }
    const refreshed = await refreshPasskeys()
    if (refreshed) {
      setPasskeyMsg({ type: 'success', text: 'تم تحديث اسم مفتاح المرور.' })
    }
    setSavingPasskeyId(null)
  }

  async function handleDeletePasskey(passkeyId: string) {
    setDeletingPasskeyId(passkeyId)
    setPasskeyMsg(null)
    const result = await deleteUserPasskey(passkeyId)
    if (!result.ok) {
      setPasskeyMsg({
        type: 'error',
        text: result.error ?? 'تعذر إزالة مفتاح المرور.',
      })
      setDeletingPasskeyId(null)
      setConfirmDeletePasskeyId(null)
      return
    }
    const refreshed = await refreshPasskeys()
    if (refreshed) {
      setPasskeyMsg({ type: 'success', text: 'تمت إزالة مفتاح المرور.' })
    }
    setDeletingPasskeyId(null)
    setConfirmDeletePasskeyId(null)
  }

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
      setPassMsg({
        type: 'error',
        text: toArabicAuthError(result.error) ?? 'تعذر تحديث كلمة المرور.',
      })
    }
  }

  async function handleStartEnroll() {
    setMfaMsg(null)
    const r = await enrollMfaTotp()
    if (r.error) {
      setMfaMsg({ type: 'error', text: toArabicAuthError(r.error) ?? r.error })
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
      setMfaMsg({
        type: 'error',
        text: toArabicAuthError(r.error) ?? 'تعذر التحقق.',
      })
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
      setMfaMsg({
        type: 'error',
        text: toArabicAuthError(r.error) ?? 'تعذر إزالة العامل.',
      })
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
        <h2 className="account-card__title">مفاتيح المرور (Passkeys)</h2>
        <p className="account-note">
          أضف مفتاح مرور لاستخدامه في تسجيل الدخول مستقبلاً.
        </p>

        {passkeyMsg && (
          <p
            className={`auth-form__message auth-form__message--${passkeyMsg.type}`}
            role={passkeyMsg.type === 'error' ? 'alert' : 'status'}
          >
            {passkeyMsg.text}
          </p>
        )}

        <label className="auth-field">
          <span className="auth-field__label">اسم مفتاح المرور (اختياري)</span>
          <input
            type="text"
            autoComplete="off"
            maxLength={120}
            value={newPasskeyName}
            onChange={(event) => setNewPasskeyName(event.target.value)}
            className="auth-field__input"
            placeholder="مثال: الحاسوب الشخصي"
          />
        </label>
        <div className="account-card__actions">
          <button
            type="button"
            className="button button--primary auth-form__submit"
            onClick={() => void handleAddPasskey()}
            disabled={addingPasskey || loadingPasskeys}
          >
            {addingPasskey ? 'جاري إضافة مفتاح المرور...' : 'إضافة مفتاح مرور'}
          </button>
        </div>

        {loadingPasskeys ? (
          <p className="empty-state">جاري تحميل مفاتيح المرور...</p>
        ) : passkeyLoadError ? (
          <p className="account-note">تعذر تحميل مفاتيح المرور.</p>
        ) : passkeys.length === 0 ? (
          <p className="account-note">لا توجد مفاتيح مرور مسجلة على حسابك.</p>
        ) : (
          <ul className="saved-list">
            {passkeys.map((passkey) => (
              <li key={passkey.id} className="saved-item saved-item--static">
                <div>
                  <label className="auth-field">
                    <span className="auth-field__label">اسم مفتاح المرور</span>
                    <input
                      type="text"
                      autoComplete="off"
                      maxLength={120}
                      value={passkeyNames[passkey.id] ?? ''}
                      onChange={(event) =>
                        setPasskeyNames((names) => ({
                          ...names,
                          [passkey.id]: event.target.value,
                        }))
                      }
                      className="auth-field__input"
                      aria-label={`اسم مفتاح المرور ${passkey.friendlyName ?? ''}`}
                    />
                  </label>
                  <p className="account-note">
                    تاريخ الإضافة: {new Date(passkey.createdAt).toLocaleDateString('ar-DZ')}
                    {passkey.lastUsedAt &&
                      ` — آخر استخدام: ${new Date(passkey.lastUsedAt).toLocaleDateString('ar-DZ')}`}
                  </p>
                </div>
                <div className="account-card__actions">
                  <button
                    type="button"
                    className="button button--ghost button--sm"
                    onClick={() => void handleRenamePasskey(passkey.id)}
                    disabled={
                      savingPasskeyId !== null ||
                      deletingPasskeyId !== null ||
                      (passkeyNames[passkey.id] ?? '').trim() ===
                        (passkey.friendlyName ?? '')
                    }
                  >
                    {savingPasskeyId === passkey.id ? 'جاري الحفظ...' : 'حفظ الاسم'}
                  </button>
                  {confirmDeletePasskeyId === passkey.id ? (
                    <>
                      <span role="alert">هل تريد إزالة مفتاح المرور هذا؟</span>
                      <button
                        type="button"
                        className="button button--ghost button--sm"
                        onClick={() => void handleDeletePasskey(passkey.id)}
                        disabled={deletingPasskeyId !== null}
                      >
                        {deletingPasskeyId === passkey.id
                          ? 'جاري الإزالة...'
                          : 'تأكيد الإزالة'}
                      </button>
                      <button
                        type="button"
                        className="button button--ghost button--sm"
                        onClick={() => setConfirmDeletePasskeyId(null)}
                        disabled={deletingPasskeyId !== null}
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="button button--ghost button--sm"
                      onClick={() => setConfirmDeletePasskeyId(passkey.id)}
                      disabled={
                        savingPasskeyId !== null || deletingPasskeyId !== null
                      }
                    >
                      إزالة مفتاح المرور
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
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
