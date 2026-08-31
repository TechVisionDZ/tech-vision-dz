import { useEffect, useState } from 'react'
import {
  getAdminComments,
  moderateComment,
  writeAdminAuditLog,
  type AdminComment,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import { useAuth } from '../lib/auth'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import { formatDateTime } from '../lib/format'
import { toAdminErrorText } from '../lib/errors'

const STATUS_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  { value: 'pending', label: 'معلق' },
  { value: 'approved', label: 'مقبول' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'deleted', label: 'محذوف' },
]

interface Message {
  type: 'success' | 'error'
  text: string
}

const STATUS_ACTIONS: Record<AdminComment['status'], AdminComment['status'][]> = {
  pending: ['approved', 'rejected'],
  approved: ['rejected', 'deleted'],
  rejected: ['approved', 'deleted'],
  deleted: ['approved'],
}

export function AdminCommentsPage() {
  const { session } = useAuth()
  const [status, setStatus] = useState('')
  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmCommentId, setConfirmCommentId] = useState<string | null>(null)

  const list = useAsyncData<AdminComment[]>(() =>
    getAdminComments({
      status: status === '' ? undefined : (status as AdminComment['status']),
    }),
  )

  useEffect(() => {
    list.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  async function handleModerate(comment: AdminComment, next: AdminComment['status']) {
    if (busy || !session?.user?.id) {
      return
    }
    const destructive = next === 'deleted'
    if (destructive && confirmCommentId !== comment.id) {
      setConfirmCommentId(comment.id)
      return
    }
    setBusy(`${next}:${comment.id}`)
    setMessage(null)
    try {
      await moderateComment(comment.id, next, session.user.id)
      const action =
        next === 'approved'
          ? 'approve_comment'
          : next === 'rejected'
            ? 'reject_comment'
            : 'delete_comment'
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action,
        table_name: 'comments',
        row_id: comment.id,
        old_value: { status: comment.status },
        new_value: { status: next },
      })
      setConfirmCommentId(null)
      const label =
        next === 'approved'
          ? 'تم قبول التعليق'
          : next === 'rejected'
            ? 'تم رفض التعليق'
            : 'تم حذف التعليق'
      setMessage({ type: 'success', text: label })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="التعليقات" />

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
        <AdminEmpty message="لا توجد تعليقات" />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>التعليق</th>
                <th>المقال</th>
                <th>الكاتب</th>
                <th>الحالة</th>
                <th>رد</th>
                <th>تاريخ الإنشاء</th>
                <th>تاريخ المراجعة</th>
                <th>المراجع</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((comment) => (
                <tr key={comment.id}>
                  <td className="admin-table__cell-wrap">{comment.body}</td>
                  <td>{comment.articleTitle ?? '—'}</td>
                  <td>{comment.authorEmail ?? '—'}</td>
                  <td>
                    <StatusBadge status={comment.status} />
                  </td>
                  <td>{comment.isReply ? 'نعم' : 'لا'}</td>
                  <td>{formatDateTime(comment.created_at)}</td>
                  <td>{formatDateTime(comment.moderated_at)}</td>
                  <td>{comment.moderatorEmail ?? '—'}</td>
                  <td>
                    {confirmCommentId === comment.id &&
                    comment.status !== 'deleted' ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف هذا التعليق؟
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleModerate(comment, 'deleted')}
                            disabled={busy != null}
                          >
                            {busy === `deleted:${comment.id}`
                              ? 'جاري الحذف...'
                              : 'تأكيد الحذف'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => setConfirmCommentId(null)}
                            disabled={busy != null}
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-row-actions">
                        {STATUS_ACTIONS[comment.status].map((next) => (
                          <button
                            key={next}
                            type="button"
                            className={`admin-btn admin-btn--sm ${
                              next === 'deleted'
                                ? 'admin-btn--danger'
                                : 'admin-btn--secondary'
                            }`}
                            onClick={() => void handleModerate(comment, next)}
                            disabled={busy != null}
                          >
                            {next === 'approved'
                              ? 'قبول'
                              : next === 'rejected'
                                ? 'رفض'
                                : 'حذف'}
                          </button>
                        ))}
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
