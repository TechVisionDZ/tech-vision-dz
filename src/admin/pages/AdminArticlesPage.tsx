import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getAdminArticles,
  type AdminArticle,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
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
  const [status, setStatus] = useState('')
  const [featured, setFeatured] = useState('')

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

  return (
    <div className="admin-page">
      <AdminPageHeader title="المقالات">
        <Link to="/admin/articles/new" className="admin-btn admin-btn--primary">
          + مقال جديد
        </Link>
      </AdminPageHeader>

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

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : list.data.length === 0 ? (
        <AdminEmpty />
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
                <th>تاريخ النشر</th>
                <th>المجدول لـ</th>
                <th>تاريخ الإنشاء</th>
                <th>آخر تحديث</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((article) => (
                <tr key={article.id}>
                  <td>{article.title ?? '—'}</td>
                  <td>
                    <StatusBadge status={article.status} />
                  </td>
                  <td>{article.authorName ?? '—'}</td>
                  <td>{article.categoryName ?? '—'}</td>
                  <td>{formatBoolean(article.featured)}</td>
                  <td>{formatDateTime(article.published_at)}</td>
                  <td>{formatDateTime(article.scheduled_for)}</td>
                  <td>{formatDateTime(article.created_at)}</td>
                  <td>{formatDateTime(article.updated_at)}</td>
                  <td>
                    <Link
                      to={`/admin/articles/${article.id}`}
                      className="admin-btn admin-btn--secondary admin-btn--sm"
                    >
                      تعديل
                    </Link>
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
