import { useEffect, useMemo, useRef, useState } from 'react'
import { useAsyncData } from '../lib/useAsyncData'
import { AdminError, AdminLoading, AdminPageHeader, StatusBadge } from '../components/AdminState'
import { formatDateTime } from '../lib/format'
import { supabase } from '../../lib/supabase/client'

interface CommentRow {
  id: string
  article_id: string
  author_id: string
  parent_id: string | null
  body: string
  status: string
  created_at: string
  updated_at: string
}

async function listComments(status: string): Promise<CommentRow[]> {
  let q = supabase
    .from('comments')
    .select('id, article_id, author_id, parent_id, body, status, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(300)
  if (status !== 'all') q = q.eq('status', status)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as CommentRow[]
}

export function AdminCommentsPage() {
  const [status, setStatus] = useState('pending')
  const [query, setQuery] = useState('')
  const statusRef = useRef(status)
  useEffect(() => { statusRef.current = status }, [status])
  const comments = useAsyncData(() => listComments(statusRef.current))
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const didMount = useRef(false)

  useEffect(() => {
    if (!didMount.current) { didMount.current = true; return }
    comments.reload()
    // Reload only when moderation status filter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = comments.data ?? []
    if (!q) return rows
    return rows.filter((c) =>
      c.body.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      c.article_id.toLowerCase().includes(q) ||
      c.author_id.toLowerCase().includes(q),
    )
  }, [comments.data, query])

  async function setCommentStatus(id: string, next: 'approved' | 'rejected' | 'hidden' | 'deleted') {
    const label = next === 'approved' ? 'الموافقة على' : next === 'rejected' ? 'رفض' : next === 'hidden' ? 'إخفاء' : 'حذف'
    if (!window.confirm(`تأكيد ${label} هذا التعليق؟`)) return
    setBusy(id)
    setMessage(null)
    const patch: Record<string, unknown> = { status: next, updated_at: new Date().toISOString() }
    if (next === 'approved' || next === 'rejected' || next === 'hidden') {
      const { data } = await supabase.auth.getUser()
      patch.moderated_by = data.user?.id ?? null
      patch.moderated_at = new Date().toISOString()
    }
    const { error } = await supabase.from('comments').update(patch).eq('id', id)
    setBusy(null)
    if (error) {
      setMessage(`تعذر تحديث التعليق: ${error.message}`)
      return
    }
    setMessage('تم تحديث حالة التعليق.')
    comments.reload()
  }

  return (
    <div>
      <AdminPageHeader title="مراجعة التعليقات" subtitle="مراجعة التعليقات قبل النشر. لا يظهر للعامة إلا التعليقات الموافق عليها.">
        <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={comments.reload}>تحديث</button>
      </AdminPageHeader>

      <div className="admin-toolbar" style={{ marginBottom: '1rem', display: 'flex', gap: '.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <label>الحالة
          <select className="admin-input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ marginInlineStart: '.5rem' }}>
            <option value="pending">قيد المراجعة</option>
            <option value="approved">منشور</option>
            <option value="rejected">مرفوض</option>
            <option value="hidden">مخفي</option>
            <option value="deleted">محذوف</option>
            <option value="all">الكل</option>
          </select>
        </label>
        <label style={{ flex: '1 1 220px' }}>بحث
          <input className="admin-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="نص/مستخدم/مقال/معرّف" style={{ marginInlineStart: '.5rem', width: 'min(420px, 100%)' }} />
        </label>
        <span style={{ color: 'var(--color-text-muted)' }}>{filtered.length} نتيجة</span>
      </div>

      {message && <p className="admin-note" role="status" style={{ marginBottom: '1rem' }}>{message}</p>}
      {comments.loading && <AdminLoading label="جارٍ تحميل التعليقات..." />}
      {comments.error && <AdminError message="تعذر تحميل التعليقات" onRetry={comments.reload} />}

      {!comments.loading && !comments.error && filtered.length === 0 && (
        <div className="admin-card" style={{ padding: '1rem' }}><p>لا توجد تعليقات مطابقة.</p></div>
      )}

      {!comments.loading && !comments.error && filtered.length > 0 && (
        <div className="admin-card" style={{ padding: '1rem', overflowX: 'auto' }}>
          <table className="admin-table">
            <thead><tr><th>التاريخ</th><th>الحالة</th><th>المقال</th><th>المستخدم</th><th>رد على</th><th>النص</th><th>إجراءات</th></tr></thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td dir="ltr" style={{ whiteSpace: 'nowrap' }}>{formatDateTime(c.created_at)}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td dir="ltr" title={c.article_id}>{c.article_id.slice(0, 8)}</td>
                  <td dir="ltr" title={c.author_id}>{c.author_id.slice(0, 8)}</td>
                  <td dir="ltr">{c.parent_id ? c.parent_id.slice(0, 8) : '—'}</td>
                  <td style={{ maxWidth: 420, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{c.body}</td>
                  <td style={{ minWidth: 220 }}>
                    <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                      <button className="admin-btn admin-btn--sm" disabled={busy===c.id || c.status==='approved'} onClick={() => void setCommentStatus(c.id,'approved')}>موافقة</button>
                      <button className="admin-btn admin-btn--secondary admin-btn--sm" disabled={busy===c.id || c.status==='rejected'} onClick={() => void setCommentStatus(c.id,'rejected')}>رفض</button>
                      <button className="admin-btn admin-btn--secondary admin-btn--sm" disabled={busy===c.id || c.status==='hidden'} onClick={() => void setCommentStatus(c.id,'hidden')}>إخفاء</button>
                      <button className="admin-btn admin-btn--danger admin-btn--sm" disabled={busy===c.id || c.status==='deleted'} onClick={() => void setCommentStatus(c.id,'deleted')}>حذف</button>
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
