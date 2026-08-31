import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  createAdminSocialLink,
  deleteAdminSocialLink,
  getAdminLanguages,
  getAdminSiteSettings,
  getAdminSocialLinks,
  isValidWebUrl,
  saveSiteSettings,
  setSocialLinkActive,
  SOCIAL_PLATFORMS,
  updateAdminSocialLink,
  writeAdminAuditLog,
  type AdminLanguage,
  type AdminSiteSettings,
  type AdminSocialLink,
  type SiteSettingsSaveInput,
  type SocialLinkSaveInput,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
} from '../components/AdminState'
import { AdminModal } from '../components/AdminModal'
import { toAdminErrorText } from '../lib/errors'
import { formatDateTime, formatBoolean } from '../lib/format'
import { SocialIcon } from '../../components/SocialIcon'
import type { SocialPlatform } from '../../lib/supabase/types'

interface Message {
  type: 'success' | 'error'
  text: string
}

interface SettingsFormState {
  site_name: string
  tagline: string
  description: string
  default_language: string
  about_content: string
  contact_content: string
}

interface SocialFormState {
  platform: SocialPlatform
  url: string
  sort_order: string
  is_active: boolean
}

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; link: AdminSocialLink }
  | null

const PLATFORM_OPTIONS = SOCIAL_PLATFORMS

function platformLabel(platform: SocialPlatform): string {
  return PLATFORM_OPTIONS.find((p) => p.value === platform)?.label ?? platform
}

export function AdminSettingsPage() {
  const { session } = useAuth()
  const settings = useAsyncData(getAdminSiteSettings)
  const social = useAsyncData(getAdminSocialLinks)
  const [languages, setLanguages] = useState<AdminLanguage[]>([])
  const [message, setMessage] = useState<Message | null>(null)
  const [modal, setModal] = useState<ModalState>(null)
  const [socialForm, setSocialForm] = useState<SocialFormState | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAdminLanguages()
      .then((rows) => {
        if (active) {
          setLanguages(rows)
        }
      })
      .catch(() => {
        if (active) {
          setMessage({ type: 'error', text: 'تعذر تحميل اللغات.' })
        }
      })
    return () => {
      active = false
    }
  }, [])

  const closeModal = () => {
    if (busy) {
      return
    }
    setModal(null)
    setSocialForm(null)
  }

  const openCreate = () => {
    if (busy) {
      return
    }
    setMessage(null)
    setConfirmDeleteId(null)
    setSocialForm({
      platform: 'facebook',
      url: '',
      sort_order: String((social.data?.length ?? 0) + 1),
      is_active: true,
    })
    setModal({ mode: 'create' })
  }

  const openEdit = (link: AdminSocialLink) => {
    if (busy) {
      return
    }
    setMessage(null)
    setConfirmDeleteId(null)
    setSocialForm({
      platform: link.platform,
      url: link.url,
      sort_order: String(link.sort_order),
      is_active: link.is_active,
    })
    setModal({ mode: 'edit', link })
  }

  const handleSaveSocial = async () => {
    if (!socialForm || busy) {
      return
    }
    const url = socialForm.url.trim()
    if (url.length === 0) {
      setMessage({ type: 'error', text: 'رابط المنصة مطلوب.' })
      return
    }
    if (!isValidWebUrl(url)) {
      setMessage({
        type: 'error',
        text: 'الرابط غير صالح. أدخل رابطاً كاملاً يبدأ بـ https://',
      })
      return
    }
    const input: SocialLinkSaveInput = {
      platform: socialForm.platform,
      url,
      sort_order: Number(socialForm.sort_order) || 0,
      is_active: socialForm.is_active,
    }
    setBusy('save-social')
    setMessage(null)
    try {
      if (modal?.mode === 'edit') {
        await updateAdminSocialLink(modal.link.id, input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'update_social_link',
          table_name: 'social_links',
          row_id: modal.link.id,
          new_value: { platform: input.platform, url: input.url },
        })
        setMessage({ type: 'success', text: 'تم تحديث الرابط بنجاح' })
      } else {
        const id = await createAdminSocialLink(input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'create_social_link',
          table_name: 'social_links',
          row_id: id,
          new_value: { platform: input.platform, url: input.url },
        })
        setMessage({ type: 'success', text: 'تمت إضافة الرابط بنجاح' })
      }
      setModal(null)
      setSocialForm(null)
      social.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleToggleActive = async (link: AdminSocialLink) => {
    if (busy) {
      return
    }
    const next = !link.is_active
    setBusy(`toggle:${link.id}`)
    setMessage(null)
    try {
      await setSocialLinkActive(link.id, next)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: next ? 'activate_social_link' : 'deactivate_social_link',
        table_name: 'social_links',
        row_id: link.id,
        new_value: { is_active: next },
      })
      setMessage({
        type: 'success',
        text: next ? 'تم تفعيل الرابط' : 'تم تعطيل الرابط',
      })
      social.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleDelete = async (link: AdminSocialLink) => {
    if (busy) {
      return
    }
    setBusy(`delete:${link.id}`)
    setMessage(null)
    try {
      await deleteAdminSocialLink(link.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_social_link',
        table_name: 'social_links',
        row_id: link.id,
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف الرابط' })
      social.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="الإعدادات" />

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {/* Site identity */}
      <section className="admin-section">
        <h2 className="admin-section__title">هوية الموقع</h2>
        <div className="admin-card">
          {settings.loading ? (
            <AdminLoading />
          ) : settings.error ? (
            <AdminError onRetry={settings.reload} />
          ) : !settings.data ? (
            <AdminEmpty message="لا توجد إعدادات بعد." />
          ) : (
            <SiteSettingsForm
              settings={settings.data}
              languages={languages}
              actorId={session?.user?.id ?? null}
              onSuccess={(text) =>
                setMessage({ type: 'success', text })
              }
              onError={(text) => setMessage({ type: 'error', text })}
            />
          )}
        </div>
      </section>

      {/* Social links */}
      <section className="admin-section">
        <div className="admin-page-header">
          <h2 className="admin-section__title" style={{ marginBlockEnd: 0 }}>
            روابط التواصل الاجتماعي
          </h2>
          <button
            type="button"
            className="admin-btn admin-btn--primary admin-btn--sm"
            onClick={openCreate}
            disabled={busy != null}
          >
            إضافة رابط
          </button>
        </div>

        {social.loading ? (
          <AdminLoading />
        ) : social.error ? (
          <AdminError onRetry={social.reload} />
        ) : social.data?.length === 0 ? (
          <AdminEmpty message="لا توجد روابط تواصل بعد. أضف رابطاً جديداً." />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>المنصة</th>
                  <th>الرابط</th>
                  <th>الترتيب</th>
                  <th>نشط</th>
                  <th>تاريخ الإنشاء</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {(social.data ?? []).map((link) => (
                  <tr key={link.id}>
                    <td>
                      <span className="admin-social-platform">
                        <SocialIcon platform={link.platform} size={16} />
                        {platformLabel(link.platform)}
                      </span>
                    </td>
                    <td className="admin-table__mono" dir="ltr">
                      {link.url}
                    </td>
                    <td>{link.sort_order}</td>
                    <td>{formatBoolean(link.is_active)}</td>
                    <td>{formatDateTime(link.created_at)}</td>
                    <td>
                      {confirmDeleteId === link.id ? (
                        <div className="admin-confirm">
                          <p className="admin-confirm__text">
                            هل أنت متأكد من حذف رابط «{platformLabel(link.platform)}
                            »؟
                          </p>
                          <div className="admin-confirm__actions">
                            <button
                              type="button"
                              className="admin-btn admin-btn--danger admin-btn--sm"
                              onClick={() => void handleDelete(link)}
                              disabled={busy != null}
                            >
                              {busy === `delete:${link.id}`
                                ? 'جاري الحذف...'
                                : 'تأكيد الحذف'}
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn--secondary admin-btn--sm"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={busy != null}
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => openEdit(link)}
                            disabled={busy != null}
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => void handleToggleActive(link)}
                            disabled={busy != null}
                          >
                            {link.is_active ? 'تعطيل' : 'تفعيل'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => setConfirmDeleteId(link.id)}
                            disabled={busy != null}
                          >
                            حذف
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && socialForm && (
        <AdminModal
          title={modal.mode === 'edit' ? 'تعديل الرابط' : 'رابط جديد'}
          onClose={closeModal}
        >
          {message?.type === 'error' && (
            <div className="admin-modal__error">{message.text}</div>
          )}

          <div className="admin-editor__grid">
            <label className="admin-field">
              <span className="admin-field__label">المنصة</span>
              <select
                className="admin-field__control"
                value={socialForm.platform}
                onChange={(e) =>
                  setSocialForm({
                    ...socialForm,
                    platform: e.target.value as SocialPlatform,
                  })
                }
              >
                {PLATFORM_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              <span className="admin-field__label">الترتيب</span>
              <input
                className="admin-field__control"
                type="number"
                min="0"
                dir="ltr"
                value={socialForm.sort_order}
                onChange={(e) =>
                  setSocialForm({ ...socialForm, sort_order: e.target.value })
                }
              />
            </label>

            <label className="admin-field">
              <span className="admin-field__label">الرابط — مطلوب</span>
              <input
                className="admin-field__control"
                dir="ltr"
                placeholder="https://..."
                value={socialForm.url}
                onChange={(e) =>
                  setSocialForm({ ...socialForm, url: e.target.value })
                }
              />
              <span className="admin-field__hint">
                يجب أن يبدأ بـ https:// (لا يُسمح ببروتوكولات غير آمنة).
              </span>
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={socialForm.is_active}
                onChange={(e) =>
                  setSocialForm({ ...socialForm, is_active: e.target.checked })
                }
              />
              <span>نشط (يظهر في الموقع)</span>
            </label>
          </div>

          <div className="admin-modal__actions">
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={closeModal}
              disabled={busy != null}
            >
              إلغاء
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={() => void handleSaveSocial()}
              disabled={busy != null}
            >
              {busy === 'save-social' ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  )
}

function settingsFormFrom(settings: AdminSiteSettings): SettingsFormState {
  return {
    site_name: settings.site_name,
    tagline: settings.tagline ?? '',
    description: settings.description ?? '',
    default_language: settings.default_language,
    about_content: settings.about_content ?? '',
    contact_content: settings.contact_content ?? '',
  }
}

interface SiteSettingsFormProps {
  settings: AdminSiteSettings
  languages: AdminLanguage[]
  actorId: string | null
  onSuccess: (text: string) => void
  onError: (text: string) => void
}

function SiteSettingsForm({
  settings,
  languages,
  actorId,
  onSuccess,
  onError,
}: SiteSettingsFormProps) {
  const [form, setForm] = useState<SettingsFormState>(() =>
    settingsFormFrom(settings),
  )
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (saving) {
      return
    }
    if (form.site_name.trim().length === 0) {
      onError('اسم الموقع مطلوب.')
      return
    }
    setSaving(true)
    try {
      const input: SiteSettingsSaveInput = {
        site_name: form.site_name.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        default_language: form.default_language,
        about_content: form.about_content,
        contact_content: form.contact_content,
      }
      await saveSiteSettings(input)
      void writeAdminAuditLog({
        actor_id: actorId,
        action: 'update_site_settings',
        table_name: 'site_settings',
        row_id: null,
        new_value: { site_name: input.site_name },
      })
      onSuccess('تم حفظ الإعدادات بنجاح')
    } catch (error) {
      onError(toAdminErrorText(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-editor__grid">
      <label className="admin-field">
        <span className="admin-field__label">اسم الموقع — مطلوب</span>
        <input
          className="admin-field__control"
          value={form.site_name}
          onChange={(e) => setForm({ ...form, site_name: e.target.value })}
        />
      </label>

      <label className="admin-field">
        <span className="admin-field__label">اللغة الافتراضية</span>
        <select
          className="admin-field__control"
          value={form.default_language}
          onChange={(e) =>
            setForm({ ...form, default_language: e.target.value })
          }
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {language.native_name} ({language.code})
            </option>
          ))}
        </select>
      </label>

      <label className="admin-field">
        <span className="admin-field__label">الشعار (tagline)</span>
        <input
          className="admin-field__control"
          value={form.tagline}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
        />
      </label>

      <label className="admin-field">
        <span className="admin-field__label">وصف الموقع</span>
        <textarea
          className="admin-field__control admin-field__control--textarea"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <span className="admin-field__hint">
          يُستخدم كوصف افتراضي لمحركات البحث عندما لا يُحدَّد وصف خاص.
        </span>
      </label>

      <label className="admin-field admin-field--full">
        <span className="admin-field__label">محتوى صفحة «حول»</span>
        <textarea
          className="admin-field__control admin-field__control--textarea"
          rows={6}
          value={form.about_content}
          onChange={(e) => setForm({ ...form, about_content: e.target.value })}
        />
        <span className="admin-field__hint">
          يُعرض في صفحة «حول» العامة (عند الحفظ تظهر محتوىً بدلاً من النص
          الافتراضي).
        </span>
      </label>

      <label className="admin-field admin-field--full">
        <span className="admin-field__label">محتوى صفحة «اتصل بنا»</span>
        <textarea
          className="admin-field__control admin-field__control--textarea"
          rows={6}
          value={form.contact_content}
          onChange={(e) =>
            setForm({ ...form, contact_content: e.target.value })
          }
        />
        <span className="admin-field__hint">
          يُعرض في صفحة «اتصل بنا» العامة (عند الحفظ تظهر محتوىً بدلاً من
          النص الافتراضي).
        </span>
      </label>

      <div className="admin-modal__actions" style={{ marginBlockEnd: 0 }}>
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={() => void handleSave()}
          disabled={saving}
        >
          {saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </div>
    </div>
  )
}
