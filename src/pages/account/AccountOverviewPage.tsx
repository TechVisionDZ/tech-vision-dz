import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase/client'
import { useAuth } from '../../lib/auth-context'
import { updateOwnAvatarUrl, updateOwnDisplayName, requestAccountDeletion, cancelAccountDeletion } from '../../lib/user-auth'
import { isValidDisplayName } from '../../lib/user-auth-utils'
import { formatDate } from '../../lib/format'
import { usePageMeta } from '../../lib/usePageMeta'
import {
  getPublicAvatarUrl,
  uploadUserAvatar,
  removeUserAvatar,
  ALLOWED_AVATAR_MIME_TYPES,
} from '../../lib/avatar'
import { clearPendingRegistration, consumePendingRegistration } from '../../lib/registration-pending'
import { getCountryOptions, GENDER_OPTIONS } from '../../lib/countries'
import { validateRegistrationProfile } from '../../lib/registration-profile'
import { completeRegistrationProfile } from '../../lib/user-auth'

interface ProfileRow {
  display_name: string | null
  email: string | null
  email_confirmed_at: string | null
  avatar_url: string | null
  created_at: string
  account_status: 'active' | 'pending_deletion' | null
  deletion_requested_at: string | null
  deletion_scheduled_for: string | null
  registration_completed_at: string | null
  gender: string | null
  country_code: string | null
  date_of_birth: string | null
}

export function AccountOverviewPage() {
  usePageMeta({ title: 'حسابي', robots: 'noindex,follow' })
  const { session, isAdmin, signOut } = useAuth()

  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [displayName, setDisplayName] = useState('')
  const [saving, setSaving] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [completeGender, setCompleteGender] = useState('')
  const [completeCountry, setCompleteCountry] = useState('')
  const [completeDob, setCompleteDob] = useState('')
  const [completeAvatar, setCompleteAvatar] = useState<File | null>(null)
  const [completeBusy, setCompleteBusy] = useState(false)
  const [completeMsg, setCompleteMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!session?.user?.id) {
        if (active) setLoadingProfile(false)
        return
      }

      // Complete pending registration (email-confirmation flow) if we have stashed data.
      let pendingCompletionMessage: string | null = null
      try {
        const pending = await consumePendingRegistration()
        if (pending) {
          const { path } = await uploadUserAvatar(session.user.id, pending.file)
          const completion = await completeRegistrationProfile({ ...pending.profile, avatarUrl: path })
          if (completion.ok) {
            clearPendingRegistration()
          } else {
            pendingCompletionMessage = completion.error ?? 'تعذر إكمال بيانات التسجيل المحفوظة على هذا المتصفح.'
          }
        }
      } catch (e) {
        pendingCompletionMessage = e instanceof Error ? e.message : 'تعذر رفع صورة الملف الشخصي المحفوظة على هذا المتصفح.'
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('display_name, email, email_confirmed_at, avatar_url, created_at, account_status, deletion_requested_at, deletion_scheduled_for, registration_completed_at, gender, country_code, date_of_birth')
        .eq('id', session.user.id)
        .maybeSingle()
      if (!active) return
      if (!error && data) {
        const row = data as ProfileRow
        setProfile(row)
        setDisplayName(row.display_name ?? '')
      }
      if (pendingCompletionMessage) {
        setMessage({
          type: 'error',
          text: pendingCompletionMessage + ' يمكنك إعادة رفع الصورة من نموذج إكمال التسجيل أدناه.',
        })
      }
      setLoadingProfile(false)
    }
    void load()
    return () => {
      active = false
    }
  }, [session?.user?.id])

  async function handleAvatarChange(file: File | undefined) {
    const userId = session?.user?.id
    if (!file || !userId) return
    setAvatarBusy(true)
    setMessage(null)
    try {
      const { path } = await uploadUserAvatar(userId, file)
      await updateOwnAvatarUrl(path)
      setProfile((p) => (p ? { ...p, avatar_url: path } : p))
      setMessage({ type: 'success', text: 'تم تحديث صورة الملف الشخصي.' })
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'تعذر رفع الصورة.',
      })
    } finally {
      setAvatarBusy(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  async function handleAvatarRemove() {
    const storagePath = profile?.avatar_url
    setAvatarBusy(true)
    setMessage(null)
    try {
      if (storagePath) {
        await removeUserAvatar(storagePath)
      }
      await updateOwnAvatarUrl(null)
      setProfile((p) => (p ? { ...p, avatar_url: null } : p))
      setMessage({ type: 'success', text: 'تمت إزالة صورة الملف الشخصي.' })
    } catch {
      setMessage({ type: 'error', text: 'تعذر إزالة الصورة.' })
    } finally {
      setAvatarBusy(false)
    }
  }

  async function handleSaveName() {
    if (!isValidDisplayName(displayName)) {
      setMessage({ type: 'error', text: 'يجب أن يكون الاسم المعروض من 1 إلى 80 حرفًا.' })
      return
    }
    setSaving(true)
    setMessage(null)
    try {
      await updateOwnDisplayName(displayName)
      setProfile((p) => (p ? { ...p, display_name: displayName.trim() } : p))
      setMessage({ type: 'success', text: 'تم تحديث الاسم المعروض.' })
    } catch {
      setMessage({ type: 'error', text: 'تعذر تحديث الاسم المعروض.' })
    } finally {
      setSaving(false)
    }
  }

  async function handleRequestDeletion() {
    setDeleteBusy(true)
    setMessage(null)
    try {
      const result = await requestAccountDeletion()
      if (!result.ok) {
        setMessage({ type: 'error', text: result.error ?? 'تعذر طلب حذف الحساب.' })
        return
      }
      if (result.status) {
        setProfile((p) => p ? { ...p, account_status: result.status!.accountStatus, deletion_requested_at: result.status!.deletionRequestedAt, deletion_scheduled_for: result.status!.deletionScheduledFor } : p)
      }
      setConfirmDelete(false)
      setMessage({ type: 'success', text: 'تم جدولة حذف الحساب. يمكنك إلغاء الطلب بتسجيل الدخول مرة أخرى خلال 15 يومًا.' })
    } finally {
      setDeleteBusy(false)
    }
  }

  async function handleCancelDeletion() {
    setDeleteBusy(true)
    setMessage(null)
    try {
      const result = await cancelAccountDeletion()
      if (!result.ok) {
        setMessage({ type: 'error', text: result.error ?? 'تعذر إلغاء طلب الحذف.' })
        return
      }
      setProfile((p) => p ? { ...p, account_status: 'active', deletion_requested_at: null, deletion_scheduled_for: null } : p)
      setMessage({ type: 'success', text: 'تم إلغاء طلب حذف الحساب. حسابك نشط الآن.' })
    } finally {
      setDeleteBusy(false)
    }
  }

  async function handleCompleteRegistration() {
    if (!session?.user?.id) return
    setCompleteMsg(null)
    const validation = validateRegistrationProfile({
      displayName: displayName || profile?.display_name || '',
      gender: completeGender,
      countryCode: completeCountry,
      dateOfBirth: completeDob,
      hasAvatar: Boolean(completeAvatar) || Boolean(profile?.avatar_url),
    })
    if (!validation.ok) {
      setCompleteMsg(validation.error)
      return
    }
    setCompleteBusy(true)
    try {
      let avatarPath = profile?.avatar_url ?? null
      if (completeAvatar) {
        const uploaded = await uploadUserAvatar(session.user.id, completeAvatar)
        avatarPath = uploaded.path
      }
      if (!avatarPath) {
        setCompleteMsg('صورة الملف الشخصي مطلوبة.')
        return
      }
      const result = await completeRegistrationProfile({
        displayName: validation.displayName,
        gender: validation.gender as 'male' | 'female' | 'prefer_not_to_say',
        countryCode: validation.countryCode,
        dateOfBirth: validation.dateOfBirth,
        avatarUrl: avatarPath,
      })
      if (!result.ok) {
        setCompleteMsg(result.error ?? 'تعذر إكمال التسجيل.')
        return
      }
      setProfile((p) => p ? {
        ...p,
        display_name: validation.displayName,
        gender: validation.gender,
        country_code: validation.countryCode,
        date_of_birth: validation.dateOfBirth,
        avatar_url: avatarPath,
        registration_completed_at: new Date().toISOString(),
      } : p)
      setCompleteMsg(null)
      setMessage({ type: 'success', text: 'تم إكمال بيانات التسجيل بنجاح.' })
    } catch (e) {
      setCompleteMsg(e instanceof Error ? e.message : 'تعذر إكمال التسجيل.')
    } finally {
      setCompleteBusy(false)
    }
  }

  const user = session?.user
  const confirmed = Boolean(user?.email_confirmed_at ?? profile?.email_confirmed_at)
  const createdAt = profile?.created_at ?? user?.created_at
  const avatarUrl = getPublicAvatarUrl(profile?.avatar_url ?? null)
  const initials = (profile?.display_name ?? user?.email ?? '?').charAt(0).toUpperCase()
  const pendingDeletion = profile?.account_status === 'pending_deletion'
  const scheduledDate = profile?.deletion_scheduled_for ? new Date(profile.deletion_scheduled_for) : null
  const [nowMs] = useState(() => Date.now())
  const remainingDays = scheduledDate ? Math.max(0, Math.ceil((scheduledDate.getTime() - nowMs) / (1000 * 60 * 60 * 24))) : null
  const needsRegistrationCompletion = Boolean(profile) && !isAdmin && !profile?.registration_completed_at
  const countryOptions = getCountryOptions('ar')
  const maxDob = new Date().toISOString().slice(0, 10)

  return (
    <div>
      <h1 className="account-title">حسابي</h1>

      {needsRegistrationCompletion && (
        <section className="account-card">
          <h2 className="account-card__title">إكمال بيانات التسجيل</h2>
          <p className="account-note" role="alert">
            حسابك لم يكتمل بعد. يجب إكمال بيانات التسجيل المطلوبة قبل اعتبار الحساب مسجّلًا بالكامل.
          </p>
          <label className="auth-field">
            <span className="auth-field__label">الاسم المعروض</span>
            <input className="auth-field__input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} />
          </label>
          <label className="auth-field">
            <span className="auth-field__label">الجنس</span>
            <select className="auth-field__input" value={completeGender} onChange={(e) => setCompleteGender(e.target.value)}>
              <option value="">اختر الجنس</option>
              {GENDER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <label className="auth-field">
            <span className="auth-field__label">الدولة</span>
            <select className="auth-field__input" value={completeCountry} onChange={(e) => setCompleteCountry(e.target.value)}>
              <option value="">اختر الدولة</option>
              {countryOptions.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
            </select>
          </label>
          <label className="auth-field">
            <span className="auth-field__label">تاريخ الميلاد</span>
            <input type="date" className="auth-field__input" value={completeDob} max={maxDob} onChange={(e) => setCompleteDob(e.target.value)} />
            <span className="auth-field__hint">يجب أن يكون عمرك 13 سنة على الأقل.</span>
          </label>
          <label className="auth-field">
            <span className="auth-field__label">صورة الملف الشخصي</span>
            <input type="file" className="auth-field__input" accept={ALLOWED_AVATAR_MIME_TYPES.join(',')} onChange={(e) => setCompleteAvatar(e.target.files?.[0] ?? null)} />
            <span className="auth-field__hint">مطلوبة إذا لم تكن لديك صورة محفوظة (JPEG/PNG/WebP، حد 2MB).</span>
          </label>
          {completeMsg && <p className="auth-form__error" role="alert">{completeMsg}</p>}
          <div className="account-card__actions">
            <button type="button" className="button button--primary" disabled={completeBusy} aria-busy={completeBusy} onClick={() => void handleCompleteRegistration()}>
              {completeBusy ? 'جارٍ الحفظ...' : 'إكمال التسجيل'}
            </button>
          </div>
        </section>
      )}

      {loadingProfile ? (
        <p className="empty-state">جارٍ تحميل الحساب...</p>
      ) : (
        <div className="account-cards">
          <section className="account-card">
            <h2 className="account-card__title">الملف الشخصي</h2>
            <div className="account-avatar" aria-live="polite">
              <div className="account-avatar__preview">
                {avatarUrl ? (
                  <img
                    className="account-avatar__image"
                    src={avatarUrl}
                    alt="صورة الملف الشخصي"
                  />
                ) : (
                  <span className="account-avatar__placeholder" aria-hidden="true">
                    {initials}
                  </span>
                )}
              </div>
              <div className="account-avatar__controls">
                <input
                  ref={fileInputRef}
                  className="account-avatar__file"
                  type="file"
                  accept={ALLOWED_AVATAR_MIME_TYPES.join(',')}
                  onChange={(e) => void handleAvatarChange(e.target.files?.[0])}
                />
                <button
                  type="button"
                  className="button button--primary button--sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={avatarBusy}
                >
                  {avatarBusy ? 'جارٍ التحميل...' : avatarUrl ? 'تغيير الصورة' : 'رفع صورة'}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    className="button button--ghost button--sm"
                    onClick={() => void handleAvatarRemove()}
                    disabled={avatarBusy}
                  >
                    إزالة الصورة
                  </button>
                )}
              </div>
            </div>
            <label className="auth-field">
              <span className="auth-field__label">الاسم المعروض</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="auth-field__input"
              />
            </label>
            <div className="account-card__actions">
              <button
                type="button"
                className="button button--primary auth-form__submit"
                onClick={() => void handleSaveName()}
                disabled={saving}
              >
                {saving ? 'جارٍ الحفظ...' : 'حفظ الاسم'}
              </button>
            </div>
            {message && (
              <p
                className={`auth-form__message auth-form__message--${message.type}`}
                role={message.type === 'error' ? 'alert' : 'status'}
              >
                {message.text}
              </p>
            )}
          </section>

          <section className="account-card">
            <h2 className="account-card__title">معلومات الحساب</h2>
            <dl className="account-list">
              <div className="account-list__row">
                <dt>البريد الإلكتروني</dt>
                <dd dir="ltr">{user?.email ?? profile?.email ?? '—'}</dd>
              </div>
              <div className="account-list__row">
                <dt>حالة البريد</dt>
                <dd>
                  {confirmed ? 'مؤكد ✓' : 'غير مؤكد — تحقق من بريدك'}
                </dd>
              </div>
              <div className="account-list__row">
                <dt>تاريخ الانضمام</dt>
                <dd>{createdAt ? formatDate(createdAt) : '—'}</dd>
              </div>
              <div className="account-list__row">
                <dt>الدور</dt>
                <dd>{isAdmin ? 'مسؤول' : 'مستخدم عادي'}</dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      {!isAdmin && (
        <section className="account-card account-card--danger">
          <h2 className="account-card__title">حذف الحساب</h2>
          {pendingDeletion ? (
            <div className="account-deletion account-deletion--pending">
              <p className="account-note" role="status">
                حسابك مجدول للحذف نهائيًا في{' '}
                <strong>{scheduledDate ? formatDate(scheduledDate.toISOString()) : '—'}</strong>
                {remainingDays !== null ? ` (بعد ${remainingDays} يوم/أيام).` : '.'}
              </p>
              <p className="account-note">
                إذا سجّلت الدخول مرة أخرى خلال فترة السماح البالغة 15 يومًا، فسيتم إلغاء طلب الحذف تلقائيًا ويعود حسابك إلى وضعه الطبيعي.
              </p>
              <div className="account-card__actions">
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => void handleCancelDeletion()}
                  disabled={deleteBusy}
                  aria-busy={deleteBusy}
                >
                  {deleteBusy ? 'جارٍ الإلغاء...' : 'إلغاء طلب الحذف'}
                </button>
              </div>
            </div>
          ) : (
            <div className="account-deletion">
              <p className="account-note">
                يمكنك طلب حذف حسابك. سيظل حسابك قيد الحذف لمدة <strong>15 يومًا</strong>. إذا سجّلت الدخول خلال هذه المدة فسيتم إلغاء الطلب تلقائيًا. بعد انتهاء المدة دون تسجيل دخول، سيتم حذف الحساب نهائيًا ولن يمكن استخدام نفس البريد الإلكتروني للتسجيل مرة أخرى.
              </p>
              {!confirmDelete ? (
                <div className="account-card__actions">
                  <button
                    type="button"
                    className="button button--danger"
                    onClick={() => setConfirmDelete(true)}
                  >
                    طلب حذف الحساب
                  </button>
                </div>
              ) : (
                <div className="account-delete-confirm" role="alertdialog" aria-label="تأكيد حذف الحساب">
                  <p className="auth-form__error">هل أنت متأكد؟ سيتم جدولة حذف حسابك بعد 15 يومًا.</p>
                  <div className="account-card__actions">
                    <button
                      type="button"
                      className="button button--danger"
                      onClick={() => void handleRequestDeletion()}
                      disabled={deleteBusy}
                      aria-busy={deleteBusy}
                    >
                      {deleteBusy ? 'جارٍ الطلب...' : 'نعم، احذف حسابي'}
                    </button>
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleteBusy}
                    >
                      تراجع
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <div className="account-card account-card--danger">
        <h2 className="account-card__title">الجلسة</h2>
        <button
          type="button"
          className="button button--ghost"
          onClick={() => void signOut()}
        >
          تسجيل الخروج
        </button>
      </div>
    </div>
  )
}
