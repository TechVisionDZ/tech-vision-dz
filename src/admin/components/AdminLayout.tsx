import { NavLink, Outlet, Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { usePageMeta } from '../../lib/usePageMeta'

const adminNav = [
  { label: 'لوحة التحكم', to: '/admin' },
  { label: 'المقالات', to: '/admin/articles' },
  { label: 'الاستطلاعات', to: '/admin/polls' },
  { label: 'التصنيفات', to: '/admin/categories' },
  { label: 'الكتّاب', to: '/admin/authors' },
  { label: 'الوسوم', to: '/admin/tags' },
  { label: 'الوسائط', to: '/admin/media' },
  { label: 'الرسائل', to: '/admin/messages' },
  { label: 'المستخدمون', to: '/admin/users' },
  { label: 'سجل التدقيق', to: '/admin/audit-log' },
  { label: 'الإعدادات', to: '/admin/settings' },
]

const analyticsNav = [
  { label: 'إحصائيات الموقع', to: '/admin/analytics' },
  { label: 'إحصائيات التحميل', to: '/admin/download-analytics' },
  { label: 'عدادات التطبيقات', to: '/admin/app-counters' },
]

const communityNav = [
  { label: 'تعليقات المقالات', to: '/admin/comments' },
  { label: 'بلاغات التعليقات', to: '/admin/comment-reports' },
]

const newsletterNav = [
  { label: 'الحملات', to: '/admin/newsletter/campaigns' },
  { label: 'المشتركون', to: '/admin/newsletter' },
]

const affiliateNav = [
  { label: 'البرامج', to: '/admin/affiliate/programs' },
  { label: 'الروابط', to: '/admin/affiliate/links' },
  { label: 'النقرات', to: '/admin/affiliate/clicks' },
]

const downloadNav = [
  { label: 'الروابط', to: '/admin/downloads' },
  { label: 'النقرات', to: '/admin/downloads/clicks' },
]

export function AdminLayout() {
  const { session, signOut } = useAuth()
  usePageMeta({ title: 'لوحة التحكم', robots: 'noindex,follow' })

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-sidebar__brand">
          TECH VISION DZ
        </Link>
        <nav className="admin-sidebar__nav" aria-label="تنقل لوحة التحكم">
          {adminNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`
              }
              end={item.to === '/admin'}
            >
              {item.label}
            </NavLink>
          ))}
          <span className="admin-sidebar__section">التحليلات</span>
          {analyticsNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`}>
              {item.label}
            </NavLink>
          ))}
          <span className="admin-sidebar__section">التعليقات</span>
          {communityNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`}>
              {item.label}
            </NavLink>
          ))}
          <span className="admin-sidebar__section">النشرة البريدية</span>
          {newsletterNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <span className="admin-sidebar__section">التسويق بالعمولة</span>
          {affiliateNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <span className="admin-sidebar__section">روابط التحميل</span>
          {downloadNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <span className="admin-topbar__user">
            {session?.user?.email ?? 'مسؤول'}
          </span>
          <button
            type="button"
            className="admin-btn admin-btn--secondary admin-btn--sm"
            onClick={() => void signOut()}
          >
            تسجيل الخروج
          </button>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
