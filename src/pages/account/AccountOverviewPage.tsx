import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase/client'
import { useAuth } from '../../lib/auth-context'
import { updateOwnAvatarUrl, updateOwnDisplayName } from '../../lib/user-auth'
import { isValidDisplayName } from '../../lib/user-auth-utils'
import { formatDate } from '../../lib/format'
import { usePageMeta } from '../../lib/usePageMeta'
import {
  getPublicAvatarUrl,
  uploadUserAvatar,
  removeUserAvatar,
  ALLOWED_AVATAR_MIME_TYPES,
} from '../../lib/avatar'

interface ProfileRow {
  display_name: string | null
  email: string | null
  email_confirmed_at: string | null
  avatar_url: string | null
  created_at: string
}

export function AccountOverviewPage() {
  usePageMeta({ title: 'حسابي', canonicalPath: '/account' })
  const { session, isAdmin, signOut } = useAuth()

  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [displayName, setDisplayName] = useState('')
  const [saving, setSaving] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!session?.user?.id) {
        if (active) setLoadingProfile(false)
        return
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('display_name, email, email_confirmed_at, avatar_url, created_at')
        .eq('id', session.user.id)
        .maybeSingle()
      if (!active) return
      if (!error && data) {
        const row = data as ProfileRow
        setProfile(row)
        setDisplayName(row.display_name ?? '')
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
      setMessage({ type: 'error', text: 'الاسم الظاهر يجب أن يتكوّن من 1 إلى 80 حرفاً.' })
      return
    }
    setSaving(true)
    setMessage(null)
    try {
      await updateOwnDisplayName(displayName)
      setProfile((p) => (p ? { ...p, display_name: displayName.trim() } : p))
      setMessage({ type: 'success', text: 'تم تحديث الاسم الظاهر.' })
    } catch {
      setMessage({ type: 'error', text: 'تعذر تحديث الاسم الظاهر.' })
    } finally {
      setSaving(false)
    }
  }

  const user = session?.user
  const confirmed = Boolean(user?.email_confirmed_at ?? profile?.email_confirmed_at)
  const createdAt = profile?.created_at ?? user?.created_at
  const avatarUrl = getPublicAvatarUrl(profile?.avatar_url ?? null)
  const initials = (profile?.display_name ?? user?.email ?? '?').charAt(0).toUpperCase()

  return (
    <div>
      <h1 className="account-title">نظرة عامة</h1>

      {loadingProfile ? (
        <p className="empty-state">جاري تحميل الحساب...</p>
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
                  {avatarBusy ? 'جاري التحميل...' : avatarUrl ? 'تغيير الصورة' : 'رفع صورة'}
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
              <span className="auth-field__label">الاسم الظاهر</span>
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
                {saving ? 'جاري الحفظ...' : 'حفظ الاسم'}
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
                <dt>الحالة</dt>
                <dd>{isAdmin ? 'مسؤول' : 'حساب قارئ'}</dd>
              </div>
            </dl>
          </section>
        </div>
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
