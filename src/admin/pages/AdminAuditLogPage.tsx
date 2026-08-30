import { getAdminAuditLog } from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
} from '../components/AdminState'
import { formatDateTime, formatJson } from '../lib/format'

export function AdminAuditLogPage() {
  const list = useAsyncData(getAdminAuditLog)

  return (
    <div className="admin-page">
      <AdminPageHeader title="سجل التدقيق" />
      <p className="admin-page__intro">
        هذا السجل للقراءة فقط ولا يمكن تعديله أو حذفه.
      </p>
      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : list.data.length === 0 ? (
        <AdminEmpty message="لا توجد إدخالات في سجل التدقيق" />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>الفاعل</th>
                <th>الإجراء</th>
                <th>الجدول</th>
                <th>معرّف الصف</th>
                <th>القيمة القديمة</th>
                <th>القيمة الجديدة</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((entry) => (
                <tr key={entry.id}>
                  <td>{formatDateTime(entry.created_at)}</td>
                  <td>{entry.actorEmail ?? '—'}</td>
                  <td>{entry.action}</td>
                  <td>{entry.table_name}</td>
                  <td>{entry.row_id ?? '—'}</td>
                  <td className="admin-table__mono">{formatJson(entry.old_value)}</td>
                  <td className="admin-table__mono">{formatJson(entry.new_value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
