import { useAsyncData } from '../lib/useAsyncData'
import { AdminError, AdminLoading, AdminPageHeader } from '../components/AdminState'
import { getAllAppDownloadTotals, getAppDownloadSeed } from '../../lib/supabase/queries/appDownloadStats'

export function AdminAppCountersPage() {
  const totals = useAsyncData(() => getAllAppDownloadTotals())
  const rows = [
    { key: 'tech-vision-dz-android' as const, name: 'TECH VISION DZ', seed: getAppDownloadSeed('tech-vision-dz-android') },
    { key: 'noor-android' as const, name: 'NOOR', seed: getAppDownloadSeed('noor-android') },
  ]
  return (
    <div>
      <AdminPageHeader title="عدادات تحميل التطبيقات" subtitle="عدادات مستقلة. يتم الزيادة ذرّياً عبر خادم Supabase عند بدء التحميل." />
      {totals.loading && <AdminLoading />}
      {totals.error && <AdminError message="تعذر تحميل العدادات" onRetry={totals.reload} />}
      <div className="admin-card" style={{ padding: '1rem' }}>
        <table className="admin-table">
          <thead><tr><th>التطبيق</th><th>المعرف</th><th>القيمة الابتدائية</th><th>الإجمالي الحالي</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>{r.name}</td>
                <td dir="ltr">{r.key}</td>
                <td>{r.seed}</td>
                <td>{totals.data?.[r.key] ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="admin-note" style={{ marginTop: '1rem' }}>لا يتم إعادة ضبط العدادات عند إعادة تطبيق الترحيلات. الزيادة تسجل فقط عند بدء تحميل عام مصرح به (بدون تسجيل دخول).</p>
      </div>
    </div>
  )
}
