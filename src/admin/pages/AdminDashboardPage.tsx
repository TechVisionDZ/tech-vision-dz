import { Link } from 'react-router-dom'
import { getAdminStats, getRecentArticles } from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import { AdminLoading, AdminError, AdminEmpty, StatusBadge } from '../components/AdminState'
import { formatDateTime } from '../lib/format'

const STAT_CARDS: { key: keyof NonNullable<Awaited<ReturnType<typeof getAdminStats>>>; label: string; to: string }[] = [
  { key: 'articles', label: 'المقالات', to: '/admin/articles' },
  { key: 'published', label: 'منشور', to: '/admin/articles' },
  { key: 'drafts', label: 'مسودات', to: '/admin/articles' },
  { key: 'scheduled', label: 'مجدولة', to: '/admin/articles' },
  { key: 'categories', label: 'الفئات', to: '/admin/categories' },
  { key: 'authors', label: 'الكتّاب', to: '/admin/authors' },
  { key: 'tags', label: 'الوسوم', to: '/admin/tags' },
  { key: 'pendingComments', label: 'التعليقات المعلقة', to: '/admin/comments' },
  { key: 'contactMessages', label: 'الرسائل', to: '/admin/messages' },
  { key: 'contactMessagesNew', label: 'الرسائل الجديدة', to: '/admin/messages' },
  { key: 'newsletterSubscribers', label: 'المشتركون', to: '/admin/newsletter' },
  { key: 'newsletterActive', label: 'المشتركون النشطون', to: '/admin/newsletter' },
]

export function AdminDashboardPage() {
  const stats = useAsyncData(getAdminStats)
  const recent = useAsyncData(() => getRecentArticles(5))

  return (
    <div className="admin-page">
      <h1 className="admin-page__title">لوحة التحكم</h1>
      <p className="admin-page__intro">
        مرحباً بك في لوحة تحكم TECH VISION DZ
      </p>

      <section className="admin-section">
        <h2 className="admin-section__title">إحصائيات</h2>
        {stats.loading ? (
          <AdminLoading />
        ) : stats.error || !stats.data ? (
          <AdminError onRetry={stats.reload} />
        ) : (
          <div className="admin-stats-grid">
            {STAT_CARDS.map((card) => (
              <Link key={card.key} to={card.to} className="admin-stat-card">
                <span className="admin-stat-card__value">
                  {stats.data?.[card.key] ?? 0}
                </span>
                <span className="admin-stat-card__label">{card.label}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section">
        <h2 className="admin-section__title">أحدث المقالات</h2>
        {recent.loading ? (
          <AdminLoading />
        ) : recent.error || !recent.data ? (
          <AdminError onRetry={recent.reload} />
        ) : recent.data.length === 0 ? (
          <AdminEmpty />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>العنوان</th>
                  <th>الحالة</th>
                  <th>الكاتب</th>
                  <th>التصنيف</th>
                  <th>آخر تحديث</th>
                </tr>
              </thead>
              <tbody>
                {recent.data.map((article) => (
                  <tr key={article.id}>
                    <td>{article.title ?? '—'}</td>
                    <td>
                      <StatusBadge status={article.status} />
                    </td>
                    <td>{article.authorName ?? '—'}</td>
                    <td>{article.categoryName ?? '—'}</td>
                    <td>{formatDateTime(article.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
