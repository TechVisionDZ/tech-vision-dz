import { useEffect, useState } from 'react'
import { getAdminComments, type AdminComment } from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import { formatDateTime } from '../lib/format'

const STATUS_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  { value: 'pending', label: 'معلق' },
  { value: 'approved', label: 'مقبول' },
  { value: 'rejected', label: 'مرفوض' },
]

export function AdminCommentsPage() {
  const [status, setStatus] = useState('')

  const list = useAsyncData<AdminComment[]>(() =>
    getAdminComments({
      status: status === '' ? undefined : (status as AdminComment['status']),
    }),
  )

  useEffect(() => {
    list.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
