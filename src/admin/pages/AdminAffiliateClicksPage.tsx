import { useEffect, useMemo, useState } from 'react'
import {
  getAdminAffiliateClicks,
  getAffiliateClickStats,
  type AffiliateClickStats,
  type AdminAffiliateClick,
} from '../lib/adminQueries'
import { AdminLoading, AdminError, AdminEmpty, AdminPageHeader } from '../components/AdminState'
import { toAdminErrorText } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { usePageMeta } from '../../lib/usePageMeta'

type StatsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; clicks: AdminAffiliateClick[]; stats: AffiliateClickStats }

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

export function AdminAffiliateClicksPage() {
  usePageMeta({ title: 'نقرات التسويق بالعمولة', robots: 'noindex,follow' })
  const [state, setState] = useState<StatsState>({ status: 'loading' })

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const clicks = await getAdminAffiliateClicks(500)
        const stats = await getAffiliateClickStats(clicks)
        if (active) {
          setState({ status: 'ready', clicks, stats })
        }
      } catch (error) {
        if (active) {
          setState({ status: 'error', message: toAdminErrorText(error) })
        }
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  const byLinkTop = useMemo(() => {
    if (state.status !== 'ready') return []
    return [...state.stats.byLink].sort((a, b) => b.count - a.count).slice(0, 10)
  }, [state])

  const byProgramTop = useMemo(() => {
    if (state.status !== 'ready') return []
    return [...state.stats.byProgram]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
  }, [state])

  const byArticleTop = useMemo(() => {
    if (state.status !== 'ready') return []
    return [...state.stats.byArticle]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
  }, [state])

  if (state.status === 'loading') {
    return (
      <div className="admin-page">
        <AdminPageHeader title="نقرات التسويق بالعمولة" />
        <AdminLoading />
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="admin-page">
        <AdminPageHeader title="نقرات التسويق بالعمولة" />
        <AdminError message={state.message} />
      </div>
    )
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="نقرات التسويق بالعمولة" />

      <section className="admin-section">
        <h2 className="admin-section__title">ملخص</h2>
        <div className="admin-stats-grid">
          <StatCard label="إجمالي النقرات" value={state.stats.total} />
          <StatCard label="روابط" value={state.stats.byLink.length} />
          <StatCard label="برامج" value={state.stats.byProgram.length} />
          <StatCard label="مقالات" value={state.stats.byArticle.length} />
        </div>
      </section>

      {state.clicks.length === 0 ? (
        <AdminEmpty message="لا توجد نقرات بعد." />
      ) : (
        <>
          <section className="admin-section">
            <div className="admin-stats-grid">
              <section className="admin-card">
                <h3 className="admin-card__title">أكثر الروابط نقراً</h3>
                {byLinkTop.length === 0 ? (
                  <p className="admin-empty-text">لا بيانات</p>
                ) : (
                  <ul className="admin-stats-simple">
                    {byLinkTop.map((item) => (
                      <li key={item.linkId}>
                        <span>{item.linkName}</span>
                        <strong>{item.count}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="admin-card">
                <h3 className="admin-card__title">النقرات حسب البرنامج</h3>
                {byProgramTop.length === 0 ? (
                  <p className="admin-empty-text">لا بيانات</p>
                ) : (
                  <ul className="admin-stats-simple">
                    {byProgramTop.map((item) => (
                      <li key={item.programId}>
                        <span>{item.programName}</span>
                        <strong>{item.count}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="admin-card">
                <h3 className="admin-card__title">النقرات حسب المقال</h3>
                {byArticleTop.length === 0 ? (
                  <p className="admin-empty-text">لا بيانات</p>
                ) : (
                  <ul className="admin-stats-simple">
                    {byArticleTop.map((item) => (
                      <li key={item.articleId}>
                        <span>{item.articleTitle}</span>
                        <strong>{item.count}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </section>

          <section className="admin-section">
            <h2 className="admin-section__title">أحدث النقرات</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>الرابط</th>
                    <th>البرنامج</th>
                    <th>المقال</th>
                  </tr>
                </thead>
                <tbody>
                  {state.clicks.slice(0, 50).map((click) => (
                    <tr key={click.id}>
                      <td>{formatDateTime(click.created_at)}</td>
                      <td dir="ltr">
                        {click.link_name ?? click.link_slug ?? '—'}
                      </td>
                      <td>{click.program_name ?? '—'}</td>
                      <td>{click.article_title ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}