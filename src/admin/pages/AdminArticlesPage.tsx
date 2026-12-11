import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  deleteArticle,
  getAdminArticles,
  publishArticle,
  setArticlePinned,
  setArticleStatus,
  writeAdminAuditLog,
  type AdminArticle,
  type ArticleStatus,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import { useAuth } from '../lib/auth'
import { toAdminErrorText } from '../lib/errors'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import { formatDateTime, formatBoolean } from '../lib/format'

const STATUS_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'published', label: 'منشور' },
  { value: 'archived', label: 'مؤرشف' },
]

export function AdminArticlesPage() {
  const { session } = useAuth()
  const [status, setStatus] = useState('')
  const [featured, setFeatured] = useState('')
  const [query, setQuery] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    id: string
    next: ArticleStatus
  } | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const list = useAsyncData<AdminArticle[]>(() =>
    getAdminArticles({
      status: status === '' ? undefined : (status as AdminArticle['status']),
      featured:
        featured === ''
          ? undefined
          : featured === 'true',
    }),
  )

  useEffect(() => {
    list.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, featured])

  const filteredArticles = (list.data ?? []).filter((article) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (article.title ?? '').toLowerCase().includes(q)
  })

  const handleDelete = async (article: AdminArticle) => {
    if (busy) {
      return
    }
    setBusy(`delete:${article.id}`)
    setMessage(null)
    try {
      await deleteArticle(article.id)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: 'delete_article',
        table_name: 'articles',
        row_id: article.id,
        old_value: { title: article.title ?? null },
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف المقال' })
      list.reload()
    } catch (error) {
      setConfirmDeleteId(null)
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handlePin = async (
    article: AdminArticle,
    next: boolean,
    priority: number,
  ) => {
    if (busy) return
    setBusy(`pin:${article.id}`)
    setMessage(null)
    try {
      await setArticlePinned(article.id, next, priority)
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action: next ? 'pin_article' : 'unpin_article',
        table_name: 'articles',
        row_id: article.id,
        old_value: {
          pinned: article.pinned,
          pin_priority: article.pin_priority,
          title: article.title ?? null,
        },
        new_value: { pinned: next, pin_priority: next ? Math.max(0, priority) : 0 },
      })
      setMessage({
        type: 'success',
        text: next ? 'تم تثبيت المقال' : 'تم إلغاء تثبيت المقال',
      })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  const handleStatusChange = async (article: AdminArticle, next: ArticleStatus) => {
    if (busy) {
      return
    }
    setBusy(`status:${article.id}`)
    setMessage(null)
    try {
      if (next === 'published') {
        await publishArticle(article.id)
      } else {
        await setArticleStatus(article.id, next)
      }
      const action =
        next === 'published'
          ? 'publish_article'
          : next === 'archived'
            ? article.status === 'published'
              ? 'archive_article'
              : 'set_status_article'
            : article.status === 'published'
              ? 'unpublish_article'
              : article.status === 'archived'
                ? 'restore_article'
                : 'set_status_article'
      void writeAdminAuditLog({
        actor_id: session?.user?.id ?? null,
        action,
        table_name: 'articles',
        row_id: article.id,
        old_value: { status: article.status, title: article.title ?? null },
        new_value: { status: next },
      })
      setConfirmAction(null)
      const label =
        next === 'published'
          ? 'تم نشر المقال'
          : next === 'archived'
            ? 'تم أرشفة المقال'
            : 'تم تحويل المقال إلى مسودة'
      setMessage({ type: 'success', text: label })
      list.reload()
    } catch (error) {
      setConfirmAction(null)
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="المقالات">
        <Link to="/admin/articles/new" className="admin-btn admin-btn--primary">
          + مقال جديد
        </Link>
      </AdminPageHeader>

      <div className="admin-filters">
        <label className="admin-filters__field admin-filters__field--wide">
          <span className="admin-filters__label">بحث</span>
          <input
            type="search"
            className="admin-filters__control"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالعنوان..."
            aria-label="البحث بالعنوان"
          />
        </label>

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

        <label className="admin-filters__field">
          <span className="admin-filters__label">مميز</span>
          <select
            className="admin-filters__control"
            value={featured}
            onChange={(e) => setFeatured(e.target.value)}
          >
            <option value="">الكل</option>
            <option value="true">مميز</option>
            <option value="false">غير مميز</option>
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
        <AdminEmpty />
      ) : filteredArticles.length === 0 ? (
        <p className="admin-empty-hint">
          لا توجد نتائج مطابقة للبحث «{query.trim()}».
        </p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>العنوان (عربي)</th>
                <th>الحالة</th>
                <th>الكاتب</th>
                <th>التصنيف</th>
                <th>مميز</th>
                <th>مثبت</th>
                <th>تاريخ النشر</th>
                <th>المجدول لـ</th>
                <th>تاريخ الإنشاء</th>
                <th>آخر تحديث</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredArticles.map((article) => (
                <tr key={article.id}>
                  <td>{article.title ?? '—'}</td>
                  <td>
                    <StatusBadge status={article.status} />
                  </td>
                  <td>{article.authorName ?? '—'}</td>
                  <td>{article.categoryName ?? '—'}</td>
                  <td>{formatBoolean(article.featured)}</td>
                  <td>
                    <div className="admin-pin-cell">
                      {article.pinned && (
                        <span className="admin-badge admin-badge--pinned">📌 مثبت</span>
                      )}
                      {article.pinned && (
                        <label className="admin-pin-cell__priority">
                          <span>الأولوية</span>
                          <input
                            type="number"
                            min={0}
                            defaultValue={article.pin_priority}
                            disabled={busy != null}
                            onBlur={(event) => {
                              const value = Number.parseInt(event.target.value, 10)
                              const next = Number.isNaN(value) ? 0 : Math.max(0, value)
                              if (next !== article.pin_priority) {
                                void handlePin(article, true, next)
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </td>
                  <td>{formatDateTime(article.published_at)}</td>
                  <td>{formatDateTime(article.scheduled_for)}</td>
                  <td>{formatDateTime(article.created_at)}</td>
                  <td>{formatDateTime(article.updated_at)}</td>
                  <td>
                    {confirmDeleteId === article.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف «{article.title ?? article.id}»؟ سيُحذف المقال وترجماته وروابط الوسائط المتعلقة به نهائياً.
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(article)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${article.id}`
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
                    ) : confirmAction && confirmAction.id === article.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          {confirmAction.next === 'published'
                            ? 'هل أنت متأكد من نشر هذا المقال؟'
                            : confirmAction.next === 'archived'
                              ? 'هل أنت متأكد من أرشفة هذا المقال؟'
                              : 'هل أنت متأكد من تحويل هذا المقال إلى مسودة؟'}
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--primary admin-btn--sm"
                            onClick={() =>
                              void handleStatusChange(article, confirmAction.next)
                            }
                            disabled={busy != null}
                          >
                            {busy === `status:${article.id}`
                              ? 'جاري التنفيذ...'
                              : 'تأكيد'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => setConfirmAction(null)}
                            disabled={busy != null}
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-row-actions">
                        <Link
                          to={`/admin/articles/${article.id}`}
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                        >
                          تعديل
                        </Link>
                        <button
                          type="button"
                          className={
                            article.pinned
                              ? 'admin-btn admin-btn--secondary admin-btn--sm'
                              : 'admin-btn admin-btn--primary admin-btn--sm'
                          }
                          onClick={() =>
                            void handlePin(
                              article,
                              !article.pinned,
                              article.pin_priority,
                            )
                          }
                          disabled={busy != null || article.status !== 'published'}
                          title={
                            article.status === 'published'
                              ? undefined
                              : 'يجب نشر المقال قبل تثبيته'
                          }
                        >
                          {busy === `pin:${article.id}`
                            ? 'جارٍ التنفيذ…'
                            : article.pinned
                              ? 'إلغاء التثبيت'
                              : 'تثبيت'}
                        </button>
                        {article.status !== 'published' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--primary admin-btn--sm"
                            onClick={() =>
                              setConfirmAction({ id: article.id, next: 'published' })
                            }
                            disabled={busy != null}
                          >
                            نشر
                          </button>
                        )}
                        {article.status !== 'draft' && article.status !== 'archived' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() =>
                              setConfirmAction({ id: article.id, next: 'draft' })
                            }
                            disabled={busy != null}
                          >
                            إلغاء النشر
                          </button>
                        )}
                        {article.status !== 'archived' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() =>
                              setConfirmAction({ id: article.id, next: 'archived' })
                            }
                            disabled={busy != null}
                          >
                            أرشفة
                          </button>
                        )}
                        {article.status === 'archived' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() =>
                              setConfirmAction({ id: article.id, next: 'draft' })
                            }
                            disabled={busy != null}
                          >
                            استعادة
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          onClick={() => setConfirmDeleteId(article.id)}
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
