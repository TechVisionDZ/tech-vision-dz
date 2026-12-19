import { useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth-context'
import { resolveRedirectDestination } from '../../lib/auth-aal'
import {
  completeRegistrationProfile,
  registerUser,
  resendConfirmationEmail,
} from '../../lib/user-auth'
import type { SocialProvider } from '../../lib/user-auth'
import { validateSignUp } from '../../lib/user-auth-utils'
import { validateRegistrationProfile } from '../../lib/registration-profile'
import { getRegistrationCountryOptions, type CountryOption } from '../../lib/countries'
import { GENDER_OPTIONS, type GenderValue } from '../../lib/countries'
import { usePageMeta } from '../../lib/usePageMeta'
import { resolveLanguage } from '../../lib/locale'
import { toArabicAuthError } from '../../lib/auth-error-messages'
import { uploadUserAvatar, validateAvatarFile, ALLOWED_AVATAR_MIME_TYPES } from '../../lib/avatar'
import {
  clearPendingRegistration,
  stashPendingOAuthConsent,
  stashPendingRegistration,
  type PendingRegistrationProfile,
} from '../../lib/registration-pending'
import { SocialAuthButtons } from '../../components/SocialAuthButtons'
import { LEGAL_CONSENT_DOCUMENTS, acceptLegalConsents } from '../../lib/legal-consent'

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
  const [gender, setGender] = useState<GenderValue | ''>('')
  const [countryCode, setCountryCode] = useState('')
  const [countryQuery, setCountryQuery] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [socialPending, setSocialPending] = useState<SocialProvider | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [requiresConfirmation, setRequiresConfirmation] = useState(false)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)
  const [legalAccepted, setLegalAccepted] = useState(false)

  const searchParams = new URLSearchParams(location.search)
  const lang = resolveLanguage(searchParams.get('lang'))
  const countries = useMemo(() => getRegistrationCountryOptions(lang), [lang])
  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase()
    if (!q) return countries
    return countries.filter((c) =>
      c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    )
  }, [countries, countryQuery])

  const maxDob = new Date().toISOString().slice(0, 10)

  if (!loading && session) {
    return <Navigate to={from} replace />
  }

  function handleAvatarChange(file: File | undefined) {
    if (!file) return
    const validationError = validateAvatarFile(file)
    if (validationError) {
      setError(validationError)
      return
    }
    setError(null)
    setAvatarFile(file)
    const url = URL.createObjectURL(file)
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return url
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting || socialPending !== null) {
      return
    }
    const accountValidation = validateSignUp({
      displayName,
      email,
      password,
      confirm,
    })
    if (!accountValidation.ok) {
      setError(accountValidation.error)
      return
    }
    const profileValidation = validateRegistrationProfile({
      displayName: accountValidation.displayName ?? displayName,
      gender,
      countryCode,
      dateOfBirth,
      hasAvatar: Boolean(avatarFile),
    })
    if (!profileValidation.ok) {
      setError(profileValidation.error)
      return
    }
    if (!avatarFile) {
      setError('يرجى اختيار صورة للملف الشخصي.')
      return
    }
    if (!legalAccepted) {
      setError('يجب الموافقة على شروط الخدمة وسياسة الخصوصية قبل إنشاء الحساب.')
      return
    }

    const pendingProfile: PendingRegistrationProfile = {
      displayName: profileValidation.displayName,
      gender: profileValidation.gender as PendingRegistrationProfile['gender'],
      countryCode: profileValidation.countryCode,
      dateOfBirth: profileValidation.dateOfBirth,
    }

    setError(null)
    setSubmitting(true)
    try {
      const result = await registerUser({
        email: accountValidation.email,
        password: accountValidation.password,
        displayName: profileValidation.displayName,
        profile: pendingProfile,
        legalConsentAccepted: legalAccepted,
      })
      if (!result.ok) {
        setError(toArabicAuthError(result.error) ?? 'تعذر إنشاء الحساب الآن.')
        return
      }

      // If we have an authenticated session, record consent server-side before
      // any protected account page becomes reachable. With email confirmation
      // there is no session yet, so the account layout enforces the same gate
      // immediately after the user signs in.
      if (result.sessionCreated && result.userId) {
        const consent = await acceptLegalConsents()
        if (!consent.ok) {
          setError(
            consent.error ??
              'تعذر حفظ الموافقة على الشروط وسياسة الخصوصية. سجّل الدخول ثم وافق من صفحة الحساب.',
          )
          return
        }
        const { path } = await uploadUserAvatar(result.userId, avatarFile)
        const completion = await completeRegistrationProfile({
          ...pendingProfile,
          avatarUrl: path,
        })
        if (!completion.ok) {
          setError(
            (toArabicAuthError(completion.error) ?? 'تعذر حفظ بيانات الملف الشخصي بعد إنشاء الحساب.') +
              ' سجّل الدخول من صفحة الحساب لإكمال صورة الملف الشخصي.',
          )
          return
        }
        clearPendingRegistration()
      } else {
        // Email confirmation required: keep a same-browser handoff for avatar
        // upload after confirmation. Name/gender/country/date of birth are also
        // sent as validated signup metadata and synced server-side on auth insert.
        await stashPendingRegistration(avatarFile, pendingProfile)
      }

      setRequiresConfirmation(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر إنشاء الحساب الآن.')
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
              أرسلنا رسالة تأكيد إلى {email}. افتح الرابط الموجود في الرسالة لتأكيد حسابك. تم حفظ بيانات ملفك الشخصي، وبعد التأكيد سجّل الدخول لإكمال رفع صورة الملف الشخصي إذا طُلب منك ذلك.
            </p>
            {resent && (
              <p className="auth-form__message auth-form__message--success" role="status">
                تم إعادة إرسال رسالة التأكيد.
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
                {resending ? 'جارٍ الإرسال...' : 'إعادة إرسال رسالة التأكيد'}
              </button>
              <Link className="button button--primary" to="/auth/login" state={{ from }}>
                الذهاب إلى تسجيل الدخول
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
            أنشئ حساباً للاطلاع على الأخبار وحفظ المقالات.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} aria-busy={submitting}>
            <label className="auth-field">
              <span className="auth-field__label">الاسم المعروض</span>
              <input
                type="text"
                required
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="auth-field__input"
                maxLength={80}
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
                minLength={8}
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

            <label className="auth-field">
              <span className="auth-field__label">الجنس</span>
              <select
                required
                className="auth-field__input"
                value={gender}
                onChange={(e) => setGender(e.target.value as GenderValue | '')}
              >
                <option value="">اختر الجنس</option>
                {GENDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>

            <label className="auth-field">
              <span className="auth-field__label">الدولة</span>
              <input
                type="text"
                className="auth-field__input"
                placeholder="ابحث عن دولة..."
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                autoComplete="off"
              />
              <select
                required
                className="auth-field__input"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                aria-label="اختر الدولة"
              >
                <option value="">اختر الدولة</option>
                {filteredCountries.map((c: CountryOption) => (
                  <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                ))}
              </select>
            </label>

            <label className="auth-field">
              <span className="auth-field__label">تاريخ الميلاد</span>
              <input
                type="date"
                required
                className="auth-field__input"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                max={maxDob}
              />
              <span className="auth-field__hint">يجب أن يكون عمرك 13 سنة على الأقل.</span>
            </label>

            <div className="auth-field">
              <span className="auth-field__label">صورة الملف الشخصي</span>
              <div className="auth-avatar-upload">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="معاينة الصورة" className="auth-avatar-upload__preview" />
                ) : (
                  <div className="auth-avatar-upload__placeholder" aria-hidden="true">؟</div>
                )}
                <input
                  type="file"
                  required={!avatarFile}
                  accept={ALLOWED_AVATAR_MIME_TYPES.join(',')}
                  className="auth-field__input"
                  onChange={(e) => handleAvatarChange(e.target.files?.[0])}
                />
              </div>
              <span className="auth-field__hint">مطلوبة. JPEG أو PNG أو WebP، بحد أقصى 2 ميغابايت.</span>
            </div>

            <label className="auth-checkbox auth-form__consent">
              <input
                type="checkbox"
                required
                checked={legalAccepted}
                onChange={(e) => {
                  setLegalAccepted(e.target.checked)
                  if (e.target.checked) setError(null)
                }}
              />
              <span>
                قرأت وأوافق على{' '}
                <Link to={LEGAL_CONSENT_DOCUMENTS.terms.path} target="_blank" rel="noopener noreferrer">
                  شروط الخدمة
                </Link>{' '}
                و{' '}
                <Link to={LEGAL_CONSENT_DOCUMENTS.privacy.path} target="_blank" rel="noopener noreferrer">
                  سياسة الخصوصية
                </Link>
                . لا يمكن إنشاء الحساب دون الموافقة عليهما.
              </span>
            </label>

            {error && (
              <p className="auth-form__error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="button button--primary auth-form__submit"
              disabled={submitting || socialPending !== null}
              aria-busy={submitting}
            >
              {submitting ? 'جارٍ إنشاء الحساب...' : 'إنشاء الحساب'}
            </button>
          </form>

          <div className="auth-card__divider">
            <span>أو</span>
          </div>

          <SocialAuthButtons
            disabled={submitting || !legalAccepted}
            onError={(message) => setError(message || null)}
            onPendingChange={setSocialPending}
            onBeforeSignIn={() => stashPendingOAuthConsent()}
          />
          {!legalAccepted && (
            <p className="auth-field__hint" role="note">
              يجب الموافقة على الشروط وسياسة الخصوصية قبل استخدام تسجيل الدخول الاجتماعي أيضاً.
            </p>
          )}

          <p className="auth-card__switch">
            لديك حساب بالفعل؟{' '}
            <Link to="/auth/login" state={{ from }}>
              سجل الدخول
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
