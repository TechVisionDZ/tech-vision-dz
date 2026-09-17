import { useEffect, useState } from 'react'
import {
  getContactMessages,
  setContactMessageStatus,
  deleteContactMessage,
  writeAdminAuditLog,
  type AdminContactMessage,
  type ContactMessageStatus,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import { useAuth } from '../lib/auth'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
} from '../components/AdminState'
import { formatDateTime } from '../lib/format'
import { toAdminErrorText } from '../lib/errors'

const STATUS_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  { value: 'new', label: 'جديدة' },
  { value: 'read', label: 'مقروءة' },
  { value: 'archived', label: 'مؤرشفة' },
]

interface Message {
  type: 'success' | 'error'
  text: string
}

interface ConfirmAction {
  id: string
  kind: 'archive' | 'delete'
}

const STATUS_ACTIONS: Record<ContactMessageStatus, ContactMessageStatus[]> = {
  new: ['read', 'archived'],
  read: ['new', 'archived'],
  archived: ['read'],
}

const ACTION_LABELS: Record<ContactMessageStatus, string> = {
  new: 'وضع كجديدة',
  read: 'وضع كمقروءة',
  archived: 'أرشفة',
}

const MESSAGE_STATUS_LABELS: Record<ContactMessageStatus, string> = {
  new: 'جديدة',
  read: 'مقروءة',
  archived: 'مؤرشفة',
}

export function AdminMessagesPage() {
  const { session } = useAuth()
  const [status, setStatus] = useState('')
  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)

  const list = useAsyncData<AdminContactMessage[]>(() =>
    getContactMessages({
      status: status === '' ? undefined : (status as ContactMessageStatus),
    }),
  )

  useEffect(() => {
    list.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  async function handleAction(entry: AdminContactMessage, next: ContactMessageStatus) {
    if (busy || !session?.user?.id) {
      return
    }
    const destructive = next === 'archived' && entry.status === 'new'
    if (destructive && confirm?.id !== entry.id) {
      setConfirm({ id: entry.id, kind: 'archive' })
      return
    }
    setBusy(`${next}:${entry.id}`)
    setMessage(null)
    try {
      await setContactMessageStatus(entry.id, next)
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action: 'set_contact_message_status',
        table_name: 'contact_messages',
        row_id: entry.id,
        old_value: { status: entry.status },
        new_value: { status: next },
      })
      setConfirm(null)
      setMessage({ type: 'success', text: 'تم تحديث حالة الرسالة' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete(entry: AdminContactMessage) {
    if (busy || !session?.user?.id) {
      return
    }
    if (confirm?.id !== entry.id) {
      setConfirm({ id: entry.id, kind: 'delete' })
      return
    }
    setBusy(`delete:${entry.id}`)
    setMessage(null)
    try {
      await deleteContactMessage(entry.id)
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action: 'delete_contact_message',
        table_name: 'contact_messages',
        row_id: entry.id,
        old_value: { status: entry.status },
      })
      setConfirm(null)
      setMessage({ type: 'success', text: 'تم حذف الرسالة' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="رسائل التواصل" />

      <div className="admin-filters">
        <label className="admin-filters__field">
          <span className="admin-filters__label">الحالة</span>
          <select
            className="admin-filters__control"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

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
        <AdminEmpty message="لا توجد رسائل" />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>المرسل</th>
                <th>الموضوع</th>
                <th>الرسالة</th>
                <th>الحالة</th>
                <th>التاريخ</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <strong>{entry.name}</strong>
                    <span className="admin-table__sub">{entry.email}</span>
                  </td>
                  <td className="admin-table__cell-wrap">{entry.subject}</td>
                  <td className="admin-table__cell-wrap">{entry.message}</td>
                  <td>
                    <span
                      className={`admin-badge admin-badge--contact-${entry.status}`}
                    >
                      {MESSAGE_STATUS_LABELS[entry.status]}
                    </span>
                  </td>
                  <td>{formatDateTime(entry.created_at)}</td>
                  <td>
                    {confirm?.id === entry.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          {confirm.kind === 'delete'
                            ? 'هل أنت متأكد من حذف هذه الرسالة؟'
                            : 'هل أنت متأكد من أرشفة هذه الرسالة؟'}
                        </p>
                        <div className="admin-confirm__actions">
                          {confirm.kind === 'delete' ? (
                            <button
                              type="button"
                              className="admin-btn admin-btn--danger admin-btn--sm"
                              onClick={() => void handleDelete(entry)}
                              disabled={busy != null}
                            >
                              {busy === `delete:${entry.id}`
                                ? 'جاري الحذف...'
                                : 'تأكيد الحذف'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn admin-btn--secondary admin-btn--sm"
                              onClick={() => void handleAction(entry, 'archived')}
                              disabled={busy != null}
                            >
                              {busy === `archived:${entry.id}`
                                ? 'جاري الأرشفة...'
                                : 'تأكيد الأرشفة'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => setConfirm(null)}
                            disabled={busy != null}
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-row-actions">
                        {STATUS_ACTIONS[entry.status].map((next) => (
                          <button
                            key={next}
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => void handleAction(entry, next)}
                            disabled={busy != null}
                          >
                            {ACTION_LABELS[next]}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--danger"
                          onClick={() => void handleDelete(entry)}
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
    </div>
  )
}