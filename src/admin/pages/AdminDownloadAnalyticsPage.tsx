import { useEffect, useState } from 'react'
import { useAsyncData } from '../lib/useAsyncData'
import { AdminError, AdminLoading, AdminPageHeader } from '../components/AdminState'
import { getDownloadAnalyticsSummary, getDownloadAnalyticsDaily, getDownloadAnalyticsTopProducts, getDownloadAnalyticsCountries } from '../../lib/supabase/queries/analytics'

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

export function AdminDownloadAnalyticsPage() {
  const [days, setDays] = useState(30)
  const summary = useAsyncData(() => getDownloadAnalyticsSummary())
  const daily = useAsyncData(() => getDownloadAnalyticsDaily(days))
  const top = useAsyncData(() => getDownloadAnalyticsTopProducts(days, 20))
  const countries = useAsyncData(() => getDownloadAnalyticsCountries(days))

  useEffect(() => { daily.reload(); top.reload(); countries.reload(); }, [days]) // eslint-disable-line react-hooks/exhaustive-deps
  const s = summary.data

  return (
    <div>
      <AdminPageHeader title="إحصائيات التحميل" subtitle="تحميلات التطبيقات والبرامج (بدون تسجيل دخول للتحميل). لا يتم تخزين IP." />
      {summary.loading && <AdminLoading />}
      {summary.error && <AdminError message="تعذر تحميل الإحصائيات" onRetry={summary.reload} />}

      <div className="admin-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
        {[
          ['الإجمالي', s?.total ?? 0],
          ['اليوم', s?.today ?? 0],
          ['آخر 7 أيام', s?.last_7_days ?? 0],
          ['آخر 30 يوم', s?.last_30_days ?? 0],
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
        <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={() => { summary.reload(); daily.reload(); top.reload(); countries.reload(); }}>تحديث</button>
      </div>

      <div className="admin-card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <h2 className="admin-section-title">التحميلات اليومية</h2>
        {daily.loading ? <AdminLoading /> : <BarChart label="التحميلات اليومية" points={(daily.data ?? []).map((p) => ({ label: p.day, value: p.downloads }))} />}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <h2 className="admin-section-title">أكثر المنتجات/التطبيقات تحميلاً</h2>
          <table className="admin-table"><thead><tr><th>المنتج</th><th>المعرف</th><th>التحميلات</th></tr></thead>
            <tbody>{(top.data ?? []).map((r) => <tr key={r.product_key}><td>{r.product_name}</td><td dir="ltr">{r.product_key}</td><td>{r.downloads}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <h2 className="admin-section-title">الدول</h2>
          <table className="admin-table"><thead><tr><th>الدولة</th><th>التحميلات</th></tr></thead>
            <tbody>{(countries.data ?? []).map((r) => <tr key={r.country_code}><td>{r.country_code}</td><td>{r.downloads}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
