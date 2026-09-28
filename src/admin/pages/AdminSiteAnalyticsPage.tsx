import { useMemo } from 'react'
import {
  getSiteVisitStats,
  getSiteVisitDaily,
  getSiteVisitCountries,
  type SiteVisitDailyPoint,
} from '../../lib/supabase/queries/siteAnalytics'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
} from '../components/AdminState'
import { formatVisitDay } from '../lib/format'
import { usePageMeta } from '../../lib/usePageMeta'

const DAILY_WINDOW_DAYS = 30
const COUNTRY_WINDOW_DAYS = 30

interface StatCardProps {
  label: string
  value: number
}

function StatCard({ label, value }: StatCardProps) {
  return (
    <span className="admin-stat-card">
      <span className="admin-stat-card__value">{value}</span>
      <span className="admin-stat-card__label">{label}</span>
    </span>
  )
}

// All three data blocks load independently: a failed section renders its own
// error state while the rest of the dashboard keeps working.
export function AdminSiteAnalyticsPage() {
  usePageMeta({ title: 'إحصائيات الزيارات', robots: 'noindex,follow' })

  const stats = useAsyncData(getSiteVisitStats)
  const daily = useAsyncData(() => getSiteVisitDaily(DAILY_WINDOW_DAYS))
  const countries = useAsyncData(() => getSiteVisitCountries(COUNTRY_WINDOW_DAYS))

  const dailyMax = useMemo(() => {
    if (!daily.data) return 0
    return daily.data.reduce((max, point) => Math.max(max, point.visitors), 0)
  }, [daily.data])

  const allDaysZero = useMemo(() => {
    return daily.data !== null && daily.data.length > 0 && dailyMax === 0
  }, [daily.data, dailyMax])

  const highestDay = useMemo(() => {
    if (!daily.data || dailyMax === 0) return null
    return daily.data.reduce<SiteVisitDailyPoint | null>(
      (best, point) => (best === null || point.visitors > best.visitors ? point : best),
      null,
    )
  }, [daily.data, dailyMax])

  const classifiedTotal =
    countries.data && countries.data.length > 0 ? (countries.data[0]?.total ?? 0) : 0

  return (
    <div className="admin-page">
      <AdminPageHeader title="إحصائيات الزيارات" />

      <section className="admin-section">
        <h2 className="admin-section__title">الملخص</h2>
        {stats.loading && stats.data === null ? (
          <AdminLoading />
        ) : stats.error && stats.data === null ? (
          <AdminError message="تعذر تحميل الملخص." onRetry={stats.reload} />
        ) : stats.data === null ? (
          <AdminEmpty message="لا توجد بيانات زيارات بعد." />
        ) : (
          <div className="admin-stats-grid">
            <StatCard label="اليوم" value={stats.data.today} />
            <StatCard label="أمس" value={stats.data.yesterday} />
            <StatCard label="آخر 7 أيام" value={stats.data.last_7_days} />
            <StatCard label="آخر 30 يوم" value={stats.data.last_30_days} />
            <StatCard label="زوار فريدون (آخر 30 يوم)" value={stats.data.unique_visitors_30d} />
            <StatCard label="الإجمالي" value={stats.data.lifetime} />
          </div>
        )}
      </section>

      <section className="admin-section">
        <h2 className="admin-section__title">الزيارات اليومية ({DAILY_WINDOW_DAYS} يوماً)</h2>
        {daily.loading && daily.data === null ? (
          <AdminLoading />
        ) : daily.error && daily.data === null ? (
          <AdminError message="تعذر تحميل الزيارات اليومية." onRetry={daily.reload} />
        ) : daily.data === null || daily.data.length === 0 ? (
          <AdminEmpty message="لا توجد بيانات يومية بعد." />
        ) : allDaysZero ? (
          <AdminEmpty message="لا توجد زيارات مسجلة في آخر 30 يوماً." />
        ) : (
          <>
            {highestDay && (
              <p className="admin-visit-bars__scale">
                أعلى قيمة: {highestDay.visitors} في {formatVisitDay(highestDay.day)}
              </p>
            )}
            <ul className="admin-visit-bars">
              {daily.data.map((point) => {
                const width = dailyMax > 0 ? (point.visitors / dailyMax) * 100 : 0
                return (
                  <li key={point.day} className="admin-visit-bars__item">
                    <span className="admin-visit-bars__date">
                      {formatVisitDay(point.day)}
                      <span className="admin-visit-bars__iso" dir="ltr">
                        {point.day}
                      </span>
                    </span>
                    <span
                      className="admin-visit-bars__track"
                      title={`${formatVisitDay(point.day)}: ${point.visitors}`}
                    >
                      <span
                        className="admin-visit-bars__fill"
                        style={{ inlineSize: `${Math.round(width)}%` }}
                      />
                    </span>
                    <strong className="admin-visit-bars__value">{point.visitors}</strong>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      <section className="admin-section">
        <h2 className="admin-section__title">الزيارات حسب الدولة</h2>
        {countries.loading && countries.data === null ? (
          <AdminLoading />
        ) : countries.error && countries.data === null ? (
          <AdminError message="تعذر تحميل بيانات الدول." onRetry={countries.reload} />
        ) : countries.data === null || countries.data.length === 0 ? (
          <AdminEmpty message="لا توجد بيانات الدول بعد (تحديد الدولة غير مفعّل)." />
        ) : (
          <>
            <p className="admin-visit-bars__scale">
              إجمالي الزيارات المصنّفة: {classifiedTotal}
            </p>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>الدولة</th>
                    <th>الزيارات</th>
                    <th>النسبة</th>
                  </tr>
                </thead>
                <tbody>
                  {countries.data.map((row) => {
                    const share = classifiedTotal > 0 ? Math.round((row.visitors / classifiedTotal) * 100) : 0
                    return (
                      <tr key={row.country_code ?? 'unknown'}>
                        <td dir="ltr">{row.country_code ?? 'غير معروف'}</td>
                        <td>{row.visitors}</td>
                        <td>{share}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}