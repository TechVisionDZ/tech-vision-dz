import { useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  createAdminAffiliateProgram,
  deleteAdminAffiliateProgram,
  getAdminAffiliatePrograms,
  setAffiliateProgramStatus,
  updateAdminAffiliateProgram,
  writeAdminAuditLog,
  type AdminAffiliateProgram,
  type AffiliateProgramInput,
  type AffiliateProgramType,
  type AffiliateStatus,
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
import { isValidAffiliateDestinationUrl } from '../lib/adminQueries'
import { usePageMeta } from '../../lib/usePageMeta'

interface ProgramFormState {
  name: string
  network: string
  type: AffiliateProgramType
  status: AffiliateStatus
  website_url: string
  description: string
  notes: string
}

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; program: AdminAffiliateProgram }
  | null

interface Message {
  type: 'success' | 'error'
  text: string
}

const PROGRAM_TYPES: { value: AffiliateProgramType; label: string }[] = [
  { value: 'affiliate', label: 'Affiliate' },
  { value: 'referral', label: 'Referral' },
  { value: 'cpa', label: 'CPA' },
]

const PROGRAM_STATUSES: { value: AffiliateStatus; label: string }[] = [
  { value: 'active', label: 'نشط' },
  { value: 'paused', label: 'موقوف مؤقتاً' },
  { value: 'archived', label: 'مؤرشف' },
]

function emptyForm(): ProgramFormState {
  return {
    name: '',
    network: '',
    type: 'affiliate',
    status: 'active',
    website_url: '',
    description: '',
    notes: '',
  }
}

function formFromProgram(program: AdminAffiliateProgram): ProgramFormState {
  return {
    name: program.name,
    network: program.network ?? '',
    type: program.type,
    status: program.status,
    website_url: program.website_url,
    description: program.description ?? '',
    notes: program.notes ?? '',
  }
}

function toProgramInput(form: ProgramFormState): AffiliateProgramInput {
  return {
    name: form.name.trim(),
    network: form.network.trim() || null,
    type: form.type,
    status: form.status,
    website_url: form.website_url.trim(),
    description: form.description.trim() || null,
    notes: form.notes.trim() || null,
  }
}

const STATUS_MESSAGES: Record<AffiliateStatus, string> = {
  active: 'تم تفعيل البرنامج',
  paused: 'تم إيقاف البرنامج مؤقتاً',
  archived: 'تم أرشفة البرنامج',
}

export function AdminAffiliateProgramsPage() {
  const { session } = useAuth()
  usePageMeta({ title: 'برامج التسويق بالعمولة', robots: 'noindex,follow' })
  const list = useAsyncData(getAdminAffiliatePrograms)
  const [modal, setModal] = useState<ModalState>(null)
  const [form, setForm] = useState<ProgramFormState | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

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

  const openEdit = (program: AdminAffiliateProgram) => {
    if (busy) {
      return
    }
    setMessage(null)
    setConfirmDeleteId(null)
    setForm(formFromProgram(program))
    setModal({ mode: 'edit', program })
  }

  const handleSave = async () => {
    if (!form || busy || !modal) {
      return
    }
    if (form.name.trim().length === 0) {
      setMessage({ type: 'error', text: 'الاسم مطلوب' })
      return
    }
    if (form.website_url.trim().length === 0) {
      setMessage({ type: 'error', text: 'رابط الموقع مطلوب' })
      return
    }
    if (!isValidAffiliateDestinationUrl(form.website_url.trim())) {
      setMessage({ type: 'error', text: 'رابط الموقع غير صالح — يجب أن يبدأ بـ https://' })
      return
    }
    setBusy('save')
    setMessage(null)
    try {
      const input = toProgramInput(form)
      if (modal.mode === 'edit') {
        await updateAdminAffiliateProgram(modal.program.id, input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'update_affiliate_program',
          table_name: 'affiliate_programs',
          row_id: modal.program.id,
          new_value: { name: input.name, type: input.type, status: input.status },
        })
        setMessage({ type: 'success', text: 'تم تحديث البرنامج بنجاح' })
      } else {
        const id = await createAdminAffiliateProgram(input)
        void writeAdminAuditLog({
          actor_id: session?.user?.id ?? null,
          action: 'create_affiliate_program',
          table_name: 'affiliate_programs',
          row_id: id,
          new_value: { name: input.name, type: input.type },
        })
        setMessage({ type: 'success', text: 'تم إنشاء البرنامج بنجاح' })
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

  const handleSetStatus = async (program: AdminAffiliateProgram, next: AffiliateStatus) => {
    if (busy) {
      return
    }
    setBusy(`status:${program.id}`)
    setMessage(null)
    try {
      await setAffiliateProgramStatus(program.id, next)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: `set_affiliate_program_status_${next}`,
        table_name: 'affiliate_programs',
        row_id: program.id,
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

  const handleDelete = async (program: AdminAffiliateProgram) => {
    if (busy) {
      return
    }
    setBusy(`delete:${program.id}`)
    setMessage(null)
    try {
      await deleteAdminAffiliateProgram(program.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_affiliate_program',
        table_name: 'affiliate_programs',
        row_id: program.id,
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف البرنامج' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="برامج التسويق بالعمولة">
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={openCreate}
          disabled={busy != null}
        >
          إضافة برنامج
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

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : list.data.length === 0 ? (
        <AdminEmpty message="لا توجد برامج بعد — أضف أول برنامج تسويق بالعمولة." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>الشبكة</th>
                <th>النوع</th>
                <th>الحالة</th>
                <th>الروابط</th>
                <th>تاريخ الإنشاء</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((program) => (
                <tr key={program.id}>
                  <td>{program.name}</td>
                  <td>{program.network ?? '—'}</td>
                  <td dir="ltr">{program.type}</td>
                  <td>
                    <StatusBadge status={program.status} />
                  </td>
                  <td>{program.links_count}</td>
                  <td>{formatDateTime(program.created_at)}</td>
                  <td>
                    {confirmDeleteId === program.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف «{program.name}»؟ سيتم حذف كل
                          روابطه المرتبطة.
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(program)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${program.id}`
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
                          onClick={() => openEdit(program)}
                          disabled={busy != null}
                        >
                          تعديل
                        </button>
                        {(program.status === 'active' || program.status === 'paused') && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() =>
                              void handleSetStatus(
                                program,
                                program.status === 'active' ? 'paused' : 'active',
                              )
                            }
                            disabled={busy != null}
                          >
                            {program.status === 'active' ? 'إيقاف مؤقت' : 'تفعيل'}
                          </button>
                        )}
                        {program.status !== 'archived' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => void handleSetStatus(program, 'archived')}
                            disabled={busy != null}
                          >
                            أرشفة
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          onClick={() => setConfirmDeleteId(program.id)}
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
          title={modal.mode === 'edit' ? 'تعديل البرنامج' : 'برنامج جديد'}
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
              <span className="admin-field__label">الشبكة (اختياري)</span>
              <input
                className="admin-field__control"
                dir="ltr"
                placeholder="Amazon Associates"
                value={form.network}
                onChange={(e) =>
                  setForm((prev) => (prev ? { ...prev, network: e.target.value } : prev))
                }
              />
            </label>
          </div>

          <div className="admin-editor__grid">
            <label className="admin-field">
              <span className="admin-field__label">النوع</span>
              <select
                className="admin-field__control"
                value={form.type}
                onChange={(e) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, type: e.target.value as AffiliateProgramType }
                      : prev,
                  )
                }
              >
                {PROGRAM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              <span className="admin-field__label">الحالة</span>
              <select
                className="admin-field__control"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, status: e.target.value as AffiliateStatus }
                      : prev,
                  )
                }
              >
                {PROGRAM_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="admin-field">
            <span className="admin-field__label">رابط الموقع (مطلوب — https://)</span>
            <input
              className="admin-field__control"
              dir="ltr"
              type="url"
              placeholder="https://..."
              value={form.website_url}
              onChange={(e) =>
                setForm((prev) =>
                  prev ? { ...prev, website_url: e.target.value } : prev,
                )
              }
            />
          </label>

          <label className="admin-field">
            <span className="admin-field__label">الوصف (اختياري)</span>
            <textarea
              className="admin-field__control admin-field__control--textarea"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((prev) =>
                  prev ? { ...prev, description: e.target.value } : prev,
                )
              }
            />
          </label>

          <label className="admin-field">
            <span className="admin-field__label">ملاحظات (اختياري)</span>
            <textarea
              className="admin-field__control admin-field__control--textarea"
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
              }
            />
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