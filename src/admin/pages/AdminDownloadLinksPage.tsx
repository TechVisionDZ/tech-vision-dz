import { useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  createAdminDownloadLink,
  deleteAdminDownloadLink,
  getAdminDownloadLinks,
  setDownloadLinkStatus,
  updateAdminDownloadLink,
  writeAdminAuditLog,
  isValidDownloadDestinationUrl,
  type AdminDownloadLink,
  type DownloadLinkInput,
  type DownloadStatus,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import { AdminModal } from '../components/AdminModal'
import { toAdminErrorText } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { slugify } from '../components/ArticleEditor/slug'
import { usePageMeta } from '../../lib/usePageMeta'

interface LinkFormState {
  name: string
  slug: string
  destination_url: string
  status: DownloadStatus
  notes: string
}

type ModalState = { mode: 'create' } | { mode: 'edit'; link: AdminDownloadLink } | null

interface Message {
  type: 'success' | 'error'
  text: string
}

function emptyForm(): LinkFormState {
  return {
    name: '',
    slug: '',
    destination_url: '',
    status: 'active',
    notes: '',
  }
}

function formFromLink(link: AdminDownloadLink): LinkFormState {
  return {
    name: link.name,
    slug: link.slug,
    destination_url: link.destination_url,
    status: link.status,
    notes: link.notes ?? '',
  }
}

function toLinkInput(form: LinkFormState): DownloadLinkInput {
  return {
    name: form.name.trim(),
    slug: form.slug.trim(),
    destination_url: form.destination_url.trim(),
    status: form.status,
    notes: form.notes.trim() || null,
  }
}

const STATUS_MESSAGES: Record<DownloadStatus, string> = {
  active: 'تم تفعيل رابط التحميل',
  paused: 'تم إيقاف رابط التحميل مؤقتاً',
  archived: 'تم أرشفة رابط التحميل',
}

export function AdminDownloadLinksPage() {
  const { session } = useAuth()
  usePageMeta({ title: 'روابط التحميل', robots: 'noindex,follow' })
  const list = useAsyncData(getAdminDownloadLinks)
  const [modal, setModal] = useState<ModalState>(null)
  const [form, setForm] = useState<LinkFormState | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  const filteredLinks = (list.data ?? []).filter((link) => {
    if (filter.trim() === '') {
      return true
    }
    const q = filter.trim().toLowerCase()
    return (
      link.name.toLowerCase().includes(q) ||
      link.slug.toLowerCase().includes(q)
    )
  })

  const closeModal = () => {
    if (busy) {
      return
    }
    setModal(null)
    setForm(null)
  }

  const openCreate = () => {
    if (busy) {
      return
    }
    setMessage(null)
    setConfirmDeleteId(null)
    setForm(emptyForm())
    setModal({ mode: 'create' })
  }

  const openEdit = (link: AdminDownloadLink) => {
    if (busy) {
      return
    }
    setMessage(null)
    setConfirmDeleteId(null)
    setForm(formFromLink(link))
    setModal({ mode: 'edit', link })
  }

  const handleSave = async () => {
    if (!form || busy || !modal) {
      return
    }
    if (form.name.trim().length === 0) {
      setMessage({ type: 'error', text: 'الاسم مطلوب' })
      return
    }
    if (form.slug.trim().length === 0) {
      setMessage({ type: 'error', text: 'الرابط (slug) مطلوب' })
      return
    }
    if (form.destination_url.trim().length === 0) {
      setMessage({ type: 'error', text: 'رابط الوجهة مطلوب' })
      return
    }
    if (!isValidDownloadDestinationUrl(form.destination_url.trim())) {
      setMessage({
        type: 'error',
        text: 'رابط الوجهة غير صالح — يجب أن يبدأ بـ https://',
      })
      return
    }
    setBusy('save')
    setMessage(null)
    try {
      const input = toLinkInput(form)
      if (modal.mode === 'edit') {
        await updateAdminDownloadLink(modal.link.id, input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'update_download_link',
          table_name: 'download_links',
          row_id: modal.link.id,
          new_value: { name: input.name, slug: input.slug, status: input.status },
        })
        setMessage({ type: 'success', text: 'تم تحديث رابط التحميل بنجاح' })
      } else {
        const id = await createAdminDownloadLink(input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'create_download_link',
          table_name: 'download_links',
          row_id: id,
          new_value: { name: input.name, slug: input.slug },
        })
        setMessage({ type: 'success', text: 'تم إنشاء رابط التحميل بنجاح' })
      }
      setModal(null)
      setForm(null)
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleSetStatus = async (link: AdminDownloadLink, next: DownloadStatus) => {
    if (busy) {
      return
    }
    setBusy(`status:${link.id}`)
    setMessage(null)
    try {
      await setDownloadLinkStatus(link.id, next)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: `set_download_link_status_${next}`,
        table_name: 'download_links',
        row_id: link.id,
        new_value: { status: next },
      })
      setMessage({ type: 'success', text: STATUS_MESSAGES[next] })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleDelete = async (link: AdminDownloadLink) => {
    if (busy) {
      return
    }
    setBusy(`delete:${link.id}`)
    setMessage(null)
    try {
      await deleteAdminDownloadLink(link.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_download_link',
        table_name: 'download_links',
        row_id: link.id,
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف رابط التحميل' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="روابط التحميل">
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={openCreate}
          disabled={busy != null}
        >
          إضافة رابط
        </button>
      </AdminPageHeader>

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      <div className="admin-field" style={{ maxInlineSize: '24rem' }}>
        <input
          className="admin-field__control"
          type="search"
          placeholder="ابحث عن رابط بالاسم أو slug..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : filteredLinks.length === 0 ? (
        <AdminEmpty message="لا توجد روابط تحميل بعد — أضف أول رابط تحميل." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>slug</th>
                <th>الحالة</th>
                <th>النقرات</th>
                <th>المقالات</th>
                <th>تاريخ الإنشاء</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredLinks.map((link) => (
                <tr key={link.id}>
                  <td>{link.name}</td>
                  <td dir="ltr">/go/d/{link.slug}</td>
                  <td>
                    <StatusBadge status={link.status} />
                  </td>
                  <td>{link.clicks_count}</td>
                  <td>{link.articles_count}</td>
                  <td>{formatDateTime(link.created_at)}</td>
                  <td>
                    {confirmDeleteId === link.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف «{link.name}»؟ سيتم فقدان سجل
                          نقراته، وستبقى المقالات المرتبطة بدون رابط تحميل.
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
                        {(link.status === 'active' || link.status === 'paused') && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() =>
                              void handleSetStatus(
                                link,
                                link.status === 'active' ? 'paused' : 'active',
                              )
                            }
                            disabled={busy != null}
                          >
                            {link.status === 'active' ? 'إيقاف مؤقت' : 'تفعيل'}
                          </button>
                        )}
                        {link.status !== 'archived' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => void handleSetStatus(link, 'archived')}
                            disabled={busy != null}
                          >
                            أرشفة
                          </button>
                        )}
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

      {modal && form && (
        <AdminModal
          title={modal.mode === 'edit' ? 'تعديل رابط التحميل' : 'رابط تحميل جديد'}
          onClose={closeModal}
          wide
        >
          {message?.type === 'error' && (
            <div className="admin-modal__error">{message.text}</div>
          )}

          <div className="admin-editor__grid">
            <label className="admin-field">
              <span className="admin-field__label">الاسم (مطلوب)</span>
              <input
                className="admin-field__control"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                }
              />
            </label>

            <label className="admin-field">
              <span className="admin-field__label">slug (مطلوب)</span>
              <input
                className="admin-field__control"
                dir="ltr"
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => (prev ? { ...prev, slug: e.target.value } : prev))
                }
              />
              <span className="admin-field__hint">
                يُستخدم في رابط /go/d/&#123;slug&#125; — يجب أن يكون فريداً وغير
                قابل للتكرار.
              </span>
            </label>
          </div>

          <label className="admin-field">
            <span className="admin-field__label">رابط الوجهة (مطلوب — https://)</span>
            <input
              className="admin-field__control"
              dir="ltr"
              type="url"
              placeholder="https://www.mediafire.com/file/..."
              value={form.destination_url}
              onChange={(e) =>
                setForm((prev) =>
                  prev ? { ...prev, destination_url: e.target.value } : prev,
                )
              }
            />
            <span className="admin-field__hint">
              يُخفى عن الزوار ويُفتح فقط عبر رابط /go/d/internal — يتم رفض
              الروابط غير الآمنة (javascript: , data: , vbscript: ...).
            </span>
          </label>

          <div className="admin-editor__grid">
            <label className="admin-field">
              <span className="admin-field__label">اسم رابط (لتوليد slug)</span>
              <div className="admin-editor__grid" style={{ gap: 'var(--space-2)' }}>
                <input
                  className="admin-field__control"
                  dir="ltr"
                  placeholder="اسم الرابط"
                  onChange={(e) => {
                    const generated = slugify(e.target.value)
                    if (generated) {
                      setForm((prev) =>
                        prev ? { ...prev, slug: generated } : prev,
                      )
                    }
                  }}
                />
                <span className="admin-field__hint">
                  اكتب اسماً لتوليد slug تلقائياً ثم عدّل الحقل أعلاه عند الحاجة.
                </span>
              </div>
            </label>

            <label className="admin-field">
              <span className="admin-field__label">الحالة</span>
              <select
                className="admin-field__control"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, status: e.target.value as DownloadStatus }
                      : prev,
                  )
                }
              >
                <option value="active">نشط</option>
                <option value="paused">موقوف مؤقتاً</option>
                <option value="archived">مؤرشف</option>
              </select>
            </label>
          </div>

          <label className="admin-field">
            <span className="admin-field__label">ملاحظات (اختياري)</span>
            <textarea
              className="admin-field__control admin-field__control--textarea"
              rows={3}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
              }
            />
            <span className="admin-field__hint">
              ملاحظات داخلية تظهر للمسؤولين فقط.
            </span>
          </label>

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
              onClick={() => void handleSave()}
              disabled={busy != null}
            >
              {busy === 'save' ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  )
}