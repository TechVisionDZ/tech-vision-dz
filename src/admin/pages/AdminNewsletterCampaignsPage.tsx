import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import {
  deleteNewsletterCampaign,
  getAdminActiveNewsletterSubscriberCount,
  getAdminNewsletterCampaigns,
  writeAdminAuditLog,
  type AdminNewsletterCampaign,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import { formatDateTime } from '../lib/format'
import { toAdminErrorText } from '../lib/errors'

interface Message {
  type: 'success' | 'error'
  text: string
}

export function AdminNewsletterCampaignsPage() {
  const { session } = useAuth()
  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const campaigns = useAsyncData<AdminNewsletterCampaign[]>(() =>
    getAdminNewsletterCampaigns(),
  )
  const subscriberCount = useAsyncData<number>(() =>
    getAdminActiveNewsletterSubscriberCount(),
  )

  const byStatus = useMemo(() => {
    const counts = { draft: 0, sending: 0, partial: 0, sent: 0, failed: 0 }
    for (const campaign of campaigns.data ?? []) {
      if (campaign.status in counts) {
        counts[campaign.status as keyof typeof counts] += 1
      }
    }
    return counts
  }, [campaigns.data])

  async function handleDelete(campaign: AdminNewsletterCampaign) {
    if (busy || !session?.user?.id) {
      return
    }
    if (confirmDeleteId !== campaign.id) {
      setConfirmDeleteId(campaign.id)
      return
    }
    setBusy(`delete:${campaign.id}`)
    setMessage(null)
    try {
      await deleteNewsletterCampaign(campaign.id)
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action: 'newsletter_campaign_delete',
        table_name: 'newsletter_campaigns',
        row_id: campaign.id,
        old_value: { subject: campaign.subject },
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف الحملة' })
      campaigns.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="حملات النشرة البريدية">
        <Link
          to="/admin/newsletter/campaigns/new"
          className="admin-btn admin-btn--primary admin-btn--sm"
        >
          إنشاء حملة
        </Link>
      </AdminPageHeader>
      <p className="admin-page__intro">
        إنشاء وإرسال نشرات بريدية لجميع المشتركين النشطين. لا تُعرض العناوين
        البريدية إلا للمشرفين، ورُبطت كل عملية إرسال بحملة مسجّلة.
      </p>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <span className="admin-stat-card__value">{byStatus.draft}</span>
          <span className="admin-stat-card__label">مسودات</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__value">{byStatus.sending}</span>
          <span className="admin-stat-card__label">قيد الإرسال</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__value">{byStatus.partial}</span>
          <span className="admin-stat-card__label">إرسال جزئي</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__value">{byStatus.sent}</span>
          <span className="admin-stat-card__label">مرسلة</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__value">{byStatus.failed}</span>
          <span className="admin-stat-card__label">فاشلة</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__value">
            {subscriberCount.data ?? '—'}
          </span>
          <span className="admin-stat-card__label">مشترك نشط</span>
        </div>
      </div>

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {campaigns.loading ? (
        <AdminLoading />
      ) : campaigns.error || !campaigns.data ? (
        <AdminError onRetry={campaigns.reload} />
      ) : campaigns.data.length === 0 ? (
        <AdminEmpty message="لا توجد حملات بعد. أنشئ حملة جديدة للبدء." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الموضوع</th>
                <th>الحالة</th>
                <th>محاولات ناجحة</th>
                <th>محاولات فاشلة</th>
                <th>تاريخ الإنشاء</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.data.map((campaign) => (
                <tr key={campaign.id}>
                  <td>{campaign.subject}</td>
                  <td>
                    <StatusBadge status={campaign.status} />
                  </td>
                  <td>{campaign.sent_count}</td>
                  <td>{campaign.failed_count}</td>
                  <td>{formatDateTime(campaign.created_at)}</td>
                  <td>
                    {confirmDeleteId === campaign.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف مسودة «{campaign.subject}»؟ لا يمكن
                          حذف الحملات المرسلة.
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(campaign)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${campaign.id}`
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
                    ) : (
                      <div className="admin-row-actions">
                        <Link
                          to={`/admin/newsletter/campaigns/${campaign.id}`}
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                        >
                          عرض
                        </Link>
                        {campaign.status === 'draft' && (
                          <>
                            <Link
                              to={`/admin/newsletter/campaigns/${campaign.id}/edit`}
                              className="admin-btn admin-btn--secondary admin-btn--sm"
                            >
                              تحرير
                            </Link>
                            <button
                              type="button"
                              className="admin-btn admin-btn--danger admin-btn--sm"
                              onClick={() => void handleDelete(campaign)}
                              disabled={busy != null}
                            >
                              حذف
                            </button>
                          </>
                        )}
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