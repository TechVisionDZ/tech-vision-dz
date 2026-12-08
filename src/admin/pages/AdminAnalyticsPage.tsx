import { useEffect, useState } from 'react'
import { useAsyncData } from '../lib/useAsyncData'
import { AdminError, AdminLoading, AdminPageHeader } from '../components/AdminState'
import { getSiteVisitStats, getSiteVisitDaily, getSiteVisitCountries, getSiteVisitTopPages, getSiteVisitRecent } from '../../lib/supabase/queries/analytics'
import { formatDateTime } from '../lib/format'

function BarChart({ points, label }: { points: Array<{ label: string; value: number }>; label: string }) {
  const max = Math.max(1, ...points.map((p) => p.value))
  return (
    <div className="admin-chart" aria-label={label}>
      <div className="admin-chart__bars">
        {points.map((p) => (
          <div key={p.label} className="admin-chart__col" title={`${p.label}: ${p.value}`}>
            <div className="admin-chart__bar" style={{ height: `${Math.max(2, (p.value / max) * 100)}%` }} />
            <span className="admin-chart__label">{p.label.slice(5)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminAnalyticsPage() {
  const [days, setDays] = useState(30)
  const stats = useAsyncData(() => getSiteVisitStats())
  const daily = useAsyncData(() => getSiteVisitDaily(days))
  const countries = useAsyncData(() => getSiteVisitCountries(days))
  const topPages = useAsyncData(() => getSiteVisitTopPages(days, 20))
  const recent = useAsyncData(() => getSiteVisitRecent(100))

  useEffect(() => { daily.reload(); countries.reload(); topPages.reload(); }, [days]) // eslint-disable-line react-hooks/exhaustive-deps

  const s = stats.data

  return (
    <div>
      <AdminPageHeader title="إحصائيات الموقع" subtitle="زيارات الموقع (بدون IP، بدون بصمة جهاز). العد اليومي فريد لكل زائر/يوم حسب توقيت الجزائر." />
      {stats.loading && <AdminLoading />}
      {stats.error && <AdminError message="تعذر تحميل الإحصائيات" onRetry={stats.reload} />}

      <div className="admin-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
        {[
          ['اليوم', s?.today ?? 0],
          ['أمس', s?.yesterday ?? 0],
          ['آخر 7 أيام', s?.last_7_days ?? 0],
          ['آخر 30 يوم', s?.last_30_days ?? 0],
          ['زوار فريدون (30 يوم)', s?.unique_visitors_30d ?? 0],
          ['الإجمالي', s?.lifetime ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="admin-card admin-stat-card">
            <div className="admin-stat-card__value">{Number(value).toLocaleString('en-US')}</div>
            <div className="admin-stat-card__label">{label}</div>
          </div>
        ))}
      </div>

      <div className="admin-toolbar" style={{ marginBottom: '1rem', display: 'flex', gap: '.75rem', alignItems: 'center' }}>
        <label>الفترة
          <select className="admin-input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>7 أيام</option>
            <option value={30}>30 يوم</option>
            <option value={90}>90 يوم</option>
          </select>
        </label>
        <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={() => { stats.reload(); daily.reload(); countries.reload(); topPages.reload(); recent.reload(); }}>تحديث</button>
      </div>

      <div className="admin-card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <h2 className="admin-section-title">الزيارات اليومية</h2>
        {daily.loading ? <AdminLoading /> : <BarChart label="الزيارات اليومية" points={(daily.data ?? []).map((p) => ({ label: p.day, value: (p as {visitors?:number;visits?:number}).visitors ?? (p as {visits?:number}).visits ?? 0 }))} />}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <h2 className="admin-section-title">الدول</h2>
          <table className="admin-table"><thead><tr><th>الدولة</th><th>الزيارات</th></tr></thead>
            <tbody>{(countries.data ?? []).map((r) => <tr key={r.country_code}><td>{r.country_code}</td><td>{(r as {visitors?:number;visits?:number}).visitors ?? (r as {visits?:number}).visits ?? 0}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <h2 className="admin-section-title">أكثر الصفحات زيارة</h2>
          <table className="admin-table"><thead><tr><th>الصفحة</th><th>الزيارات</th></tr></thead>
            <tbody>{(topPages.data ?? []).map((r) => <tr key={r.page_path}><td dir="ltr">{r.page_path}</td><td>{(r as {visitors?:number;visits?:number}).visitors ?? (r as {visits?:number}).visits ?? 0}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div className="admin-card" style={{ padding: '1rem', marginTop: '1rem' }}>
        <h2 className="admin-section-title">آخر الزيارات (بدون معرف شخصي)</h2>
        <table className="admin-table"><thead><tr><th>الوقت</th><th>التاريخ (الجزائر)</th><th>الدولة</th><th>الصفحة</th></tr></thead>
          <tbody>{(recent.data ?? []).map((r, i) => (
            <tr key={`${r.visited_at}-${i}`}><td dir="ltr">{formatDateTime(r.visited_at)}</td><td dir="ltr">{r.visit_date}</td><td>{r.country_code ?? '—'}</td><td dir="ltr">{r.page_path ?? '—'}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}
