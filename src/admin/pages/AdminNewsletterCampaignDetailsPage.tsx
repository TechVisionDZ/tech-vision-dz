import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import {
  getAdminNewsletterCampaign,
  getAdminNewsletterDeliveryRows,
  sendNewsletterCampaign,
  summarizeCampaignDeliveries,
  writeAdminAuditLog,
  type AdminNewsletterCampaignDetail,
  type AdminNewsletterDeliveryRow,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import { AdminModal } from '../components/AdminModal'
import { formatDateTime } from '../lib/format'
import { toAdminErrorText } from '../lib/errors'

interface Message {
  type: 'success' | 'error'
  text: string
}

const DELIVERY_STATUS_LABELS: Record<string, string> = {
  queued: 'في الانتظار',
  sent: 'أُرسلت',
  failed: 'فشلت',
}

export function AdminNewsletterCampaignDetailsPage() {
  const { id } = useParams()
  const { session } = useAuth()

  const campaign = useAsyncData<AdminNewsletterCampaignDetail | null>(() =>
    id ? getAdminNewsletterCampaign(id) : Promise.resolve(null),
  )
  const deliveries = useAsyncData<AdminNewsletterDeliveryRow[]>(() =>
    id ? getAdminNewsletterDeliveryRows(id) : Promise.resolve([]),
  )

  // Unique-recipient statistics are derived from the delivery log, not from the
  // stored campaign counters (which accumulate per attempt and would double
  // count a recipient on retry).
  const summary = useMemo(
    () => summarizeCampaignDeliveries(deliveries.data),
    [deliveries.data],
  )

  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'test' | 'send' | null>(null)

  async function handleSend(action: 'test' | 'send') {
    if (busy || !id || !session?.access_token || !session?.user?.id) {
      return
    }
    setBusy(true)
    setMessage(null)
    setConfirm(null)
    try {
      const result = await sendNewsletterCampaign(
        id,
        session.access_token,
        action === 'test',
      )
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action: action === 'test'
          ? 'newsletter_campaign_test_send'
          : 'newsletter_campaign_send',
        table_name: 'newsletter_campaigns',
        row_id: id,
        new_value: {
          recipients: result.recipients,
          sent: result.sent,
          failed: result.failed,
        },
      })
      if (action === 'test') {
        setMessage({
          type: 'success',
          text: 'تم إرسال رسالة تجريبية إلى عنوان الاختبار المُعد على الخادم.',
        })
      } else {
        setMessage({
          type: 'success',
          text:
            result.failed > 0
              ? `أُرسلت النشرة: نجحت ${result.sent} وفشلت ${result.failed}.`
              : `أُرسلت النشرة بنجاح إلى ${result.sent} مستلم.`,
        })
      }
      campaign.reload()
      deliveries.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={campaign.data ? campaign.data.subject : 'تفاصيل الحملة'}
      >
        <Link
          to="/admin/newsletter/campaigns"
          className="admin-btn admin-btn--secondary admin-btn--sm"
        >
          العودة للحملات
        </Link>
      </AdminPageHeader>
      <p className="admin-page__intro">
        سجل الإرسال الخاص بالحملة ونتائج كل استلام.
      </p>

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {campaign.loading ? (
        <AdminLoading />
      ) : campaign.error || !campaign.data ? (
        <AdminError onRetry={campaign.reload} />
      ) : (
        <div className="admin-section">
          <div className="admin-editor__status">
            <span className="admin-editor__status-label">الحالة:</span>
            <StatusBadge status={campaign.data.status} />
          </div>

          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <span className="admin-stat-card__value">
                {summary.uniqueRecipients}
              </span>
              <span className="admin-stat-card__label">مستلمون فريدون</span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-card__value">{summary.delivered}</span>
              <span className="admin-stat-card__label">وصلت (فريدون)</span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-card__value">{summary.failed}</span>
              <span className="admin-stat-card__label">فشلت (فريدون)</span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-card__value">{summary.queued}</span>
              <span className="admin-stat-card__label">في الانتظار (فريدون)</span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-card__value">{summary.attempts}</span>
              <span className="admin-stat-card__label">محاولات الإرسال</span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-card__value">
                {formatDateTime(campaign.data.created_at)}
              </span>
              <span className="admin-stat-card__label">تاريخ الإنشاء</span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-card__value">
                {formatDateTime(campaign.data.sent_at)}
              </span>
              <span className="admin-stat-card__label">تاريخ الإرسال</span>
            </div>
          </div>

          {campaign.data.status === 'draft' && (
            <div className="admin-footer-actions">
              <Link
                to={`/admin/newsletter/campaigns/${campaign.data.id}/edit`}
                className="admin-btn admin-btn--secondary"
              >
                تحرير المسودة
              </Link>
              <button
                type="button"
                className="admin-btn admin-btn--secondary"
                onClick={() => setConfirm('test')}
                disabled={busy}
              >
                إرسال تجريبي
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={() => setConfirm('send')}
                disabled={busy}
              >
                إرسال نهائي
              </button>
            </div>
          )}
          {(campaign.data.status === 'failed' ||
            campaign.data.status === 'partial') && (
            <div className="admin-footer-actions">
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={() => setConfirm('send')}
                disabled={busy}
              >
                {campaign.data.status === 'partial' ? 'متابعة الإرسال' : 'إعادة المحاولة'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="admin-section">
        <h2 className="admin-section__title">سجل الإرسال</h2>
        {deliveries.loading ? (
          <AdminLoading />
        ) : deliveries.error ? (
          <AdminError onRetry={deliveries.reload} />
        ) : deliveries.data == null || deliveries.data.length === 0 ? (
          <AdminEmpty message="لم تُسجّل أي رسائل بعد." />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>البريد الإلكتروني</th>
                  <th>الحالة</th>
                  <th>النوع</th>
                  <th>محاولة</th>
                  <th>الإرسال</th>
                  <th>معرّف المزود</th>
                  <th>الخطأ</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.data.map((row) => (
                  <tr key={row.id}>
                    <td className="admin-table__mono">{row.email}</td>
                    <td>
                      <span
                        className={`admin-badge ${
                          row.status === 'sent'
                            ? 'admin-badge--approved'
                            : row.status === 'failed'
                              ? 'admin-badge--rejected'
                              : 'admin-badge--pending'
                        }`}
                      >
                        {DELIVERY_STATUS_LABELS[row.status] ?? row.status}
                      </span>
                    </td>
                    <td>{row.is_test ? 'تجريبي' : 'القائمة'}</td>
                    <td>{formatDateTime(row.attempted_at)}</td>
                    <td>{formatDateTime(row.sent_at)}</td>
                    <td className="admin-table__mono">
                      {row.provider_message_id ?? '—'}
                    </td>
                    <td>{row.error_text ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {confirm && (
        <AdminModal
          title={confirm === 'test' ? 'تأكيد الإرسال التجريبي' : 'تأكيد الإرسال النهائي'}
          onClose={() => setConfirm(null)}
          wide
        >
          <p>
            {confirm === 'test'
              ? 'سيصلك بريد تجريبي واحد فقط إلى عنوان الاختبار المُعد على الخادم، دون أي تغيير على حالة الحملة.'
              : campaign.data?.status === 'failed'
                ? 'ستُعاد محاولة الإرسال فقط إلى المستلمين الذين لم تصلهم النشرة، دون نسخ مكررة.'
                : 'سيتم إرسال النشرة إلى جميع المشتركين النشطين (حتى 100 مستلم). لا يمكن إلغاء الإرسال بعد التأكيد، ولا يُسمح بالنسخ المكررة.'}
          </p>
          <div className="admin-modal__actions">
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              onClick={() => void handleSend(confirm)}
              disabled={busy}
            >
              {busy ? 'جاري الإرسال...' : 'تأكيد الإرسال'}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setConfirm(null)}
              disabled={busy}
            >
              إلغاء
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  )
}