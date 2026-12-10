import { useMemo, useState } from 'react'
import { useAsyncData } from '../lib/useAsyncData'
import { AdminError, AdminLoading, AdminPageHeader, StatusBadge } from '../components/AdminState'
import { formatDateTime } from '../lib/format'
import { supabase } from '../../lib/supabase/client'

interface ReportComment { id: string; body: string | null; status: string | null; article_id: string | null }
interface ReportRow {
  id: string
  comment_id: string
  reporter_user_id: string
  reason: string
  status: string
  created_at: string
  reviewed_at: string | null
  comment: ReportComment | null
}

type RawReportRow = Omit<ReportRow, 'comment'> & { comment: ReportComment | ReportComment[] | null }

function normalizeComment(value: RawReportRow['comment']): ReportComment | null {
  if (!value) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

async function listReports(): Promise<ReportRow[]> {
  const { data, error } = await supabase
    .from('comment_reports')
    .select('id, comment_id, reporter_user_id, reason, status, created_at, reviewed_at, comment:comments(id, body, status, article_id)')
    .order('created_at', { ascending: false })
    .limit(300)
  if (error) throw error
  return ((data ?? []) as RawReportRow[]).map((row) => ({ ...row, comment: normalizeComment(row.comment) }))
}

export function AdminCommentReportsPage() {
  const reports = useAsyncData(listReports)
  const [status, setStatus] = useState('open')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (reports.data ?? []).filter((r) => {
      if (status !== 'all' && r.status !== status) return false
      if (!q) return true
      const body = r.comment?.body?.toLowerCase() ?? ''
      const articleId = r.comment?.article_id?.toLowerCase() ?? ''
      return r.reason.toLowerCase().includes(q) || r.comment_id.toLowerCase().includes(q) || r.reporter_user_id.toLowerCase().includes(q) || body.includes(q) || articleId.includes(q)
    })
  }, [reports.data, status, query])

  async function mark(id: string, next: 'reviewed' | 'dismissed') {
    if (!window.confirm(next === 'reviewed' ? 'تأكيد وضع البلاغ كمراجع؟' : 'تأكيد رفض البلاغ؟')) return
    setBusy(id)
    setMessage(null)
    const { data } = await supabase.auth.getUser()
    const { error } = await supabase.from('comment_reports').update({ status: next, reviewed_at: new Date().toISOString(), reviewed_by: data.user?.id ?? null }).eq('id', id)
    setBusy(null)
    if (error) { setMessage(`فشل تحديث البلاغ: ${error.message}`); return }
    setMessage('تم تحديث البلاغ.')
    reports.reload()
  }

  return (
    <div>
      <AdminPageHeader title="بلاغات التعليقات" subtitle="مراجعة البلاغات المقدمة من المستخدمين على التعليقات.">
        <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={reports.reload}>تحديث</button>
      </AdminPageHeader>

      <div className="admin-toolbar" style={{ marginBottom: '1rem', display: 'flex', gap: '.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <label>الحالة
          <select className="admin-input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ marginInlineStart: '.5rem' }}>
            <option value="open">مفتوح</option>
            <option value="reviewed">تمت المراجعة</option>
            <option value="dismissed">مرفوض</option>
            <option value="all">الكل</option>
          </select>
        </label>
        <label style={{ flex: '1 1 220px' }}>بحث
          <input className="admin-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="نص/مستخدم/تعليق/مقال" style={{ marginInlineStart: '.5rem', width: 'min(420px, 100%)' }} />
        </label>
        <span style={{ color: 'var(--color-text-muted)' }}>{filtered.length} بلاغ</span>
      </div>

      {message && <p className="admin-note" role="status" style={{ marginBottom: '1rem' }}>{message}</p>}
      {reports.loading && <AdminLoading label="جارٍ تحميل البلاغات..." />}
      {reports.error && <AdminError message="تعذر تحميل البلاغات" onRetry={reports.reload} />}

      {!reports.loading && !reports.error && filtered.length === 0 && (
        <div className="admin-card" style={{ padding: '1rem' }}><p>لا توجد بلاغات مطابقة.</p></div>
      )}

      {!reports.loading && !reports.error && filtered.length > 0 && (
        <div className="admin-card" style={{ padding: '1rem', overflowX: 'auto' }}>
          <table className="admin-table">
            <thead><tr><th>التاريخ</th><th>الحالة</th><th>التعليق</th><th>المُبلِّغ</th><th>سبب البلاغ</th><th>إجراء</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td dir="ltr" style={{ whiteSpace: 'nowrap' }}>{formatDateTime(r.created_at)}</td>
                  <td><StatusBadge status={r.status === 'open' ? 'pending' : r.status === 'reviewed' ? 'approved' : 'rejected'} /> <span style={{ marginInlineStart: '.35rem' }}>{r.status}</span></td>
                  <td style={{ minWidth: 220, maxWidth: 420 }}>
                    <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.comment?.body?.trim() || <span style={{ color: 'var(--color-text-muted)' }}>تعذّر تحميل محتوى التعليق</span>}</div>
                    <div style={{ marginTop: '.35rem', fontSize: '.78rem', color: 'var(--color-text-muted)', display: 'flex', gap: '.75rem', flexWrap: 'wrap' }}>
                      <span dir="ltr" title={r.comment_id}>ID: {r.comment_id.slice(0, 8)}</span>
                      {r.comment?.status ? <span>Status: {r.comment.status}</span> : null}
                      {r.comment?.article_id ? <span dir="ltr" title={r.comment.article_id}>Article: {r.comment.article_id.slice(0, 8)}</span> : null}
                    </div>
                  </td>
                  <td dir="ltr" title={r.reporter_user_id}>{r.reporter_user_id.slice(0, 8)}</td>
                  <td style={{ maxWidth: 320, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.reason}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                      <button className="admin-btn admin-btn--sm" disabled={busy===r.id || r.status!=='open'} onClick={() => void mark(r.id, 'reviewed')}>تمت المراجعة</button>
                      <button className="admin-btn admin-btn--secondary admin-btn--sm" disabled={busy===r.id || r.status!=='open'} onClick={() => void mark(r.id, 'dismissed')}>رفض البلاغ</button>
                    </div>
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
