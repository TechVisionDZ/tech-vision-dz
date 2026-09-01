import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase/client'
import { useAuth } from '../../lib/auth-context'
import { updateOwnDisplayName } from '../../lib/user-auth'
import { isValidDisplayName } from '../../lib/user-auth-utils'
import { formatDate } from '../../lib/format'
import { usePageMeta } from '../../lib/usePageMeta'

interface ProfileRow {
  display_name: string | null
  email: string | null
  email_confirmed_at: string | null
  created_at: string
}

export function AccountOverviewPage() {
  usePageMeta({ title: 'حسابي', canonicalPath: '/account' })
  const { session, isAdmin, signOut } = useAuth()

  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [displayName, setDisplayName] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!session?.user?.id) {
        if (active) setLoadingProfile(false)
        return
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('display_name, email, email_confirmed_at, created_at')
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

  return (
    <div>
      <h1 className="account-title">نظرة عامة</h1>

      {loadingProfile ? (
        <p className="empty-state">جاري تحميل الحساب...</p>
      ) : (
        <div className="account-cards">
          <section className="account-card">
            <h2 className="account-card__title">الملف الشخصي</h2>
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
