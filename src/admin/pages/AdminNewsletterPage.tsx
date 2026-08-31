import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  deleteNewsletterSubscriber,
  getAdminNewsletterSubscribers,
  setNewsletterSubscriberActive,
  writeAdminAuditLog,
  type AdminNewsletterSubscriber,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminPageHeader,
} from '../components/AdminState'
import { formatDateTime } from '../lib/format'
import { toAdminErrorText } from '../lib/errors'

interface Message {
  type: 'success' | 'error'
  text: string
}

export function AdminNewsletterPage() {
  const { session } = useAuth()
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const list = useAsyncData<AdminNewsletterSubscriber[]>(() =>
    getAdminNewsletterSubscribers(search),
  )

  useEffect(() => {
    list.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  async function handleToggleActive(
    subscriber: AdminNewsletterSubscriber,
    next: boolean,
  ) {
    if (busy || !session?.user?.id) {
      return
    }
    setBusy(`${next}:${subscriber.id}`)
    setMessage(null)
    try {
      await setNewsletterSubscriberActive(subscriber.id, next)
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action: next
          ? 'reactivate_newsletter_subscriber'
          : 'unsubscribe_newsletter_subscriber',
        table_name: 'newsletter_subscribers',
        row_id: subscriber.id,
        old_value: { is_active: subscriber.is_active },
        new_value: { is_active: next },
      })
      setMessage({
        type: 'success',
        text: next ? 'تمت إعادة تفعيل المشترك' : 'تم إلغاء اشتراك المشترك',
      })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete(subscriber: AdminNewsletterSubscriber) {
    if (busy || !session?.user?.id) {
      return
    }
    if (confirmDeleteId !== subscriber.id) {
      setConfirmDeleteId(subscriber.id)
      return
    }
    setBusy(`delete:${subscriber.id}`)
    setMessage(null)
    try {
      await deleteNewsletterSubscriber(subscriber.id)
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action: 'delete_newsletter_subscriber',
        table_name: 'newsletter_subscribers',
        row_id: subscriber.id,
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف المشترك' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="المشتركون في النشرة البريدية" />
      <p className="admin-page__intro">
        إدارة المشتركين في النشرة البريدية. رسائلهم الإلكترونية خاصة ولا تظهر
        للعموم.
      </p>

      <div className="admin-filters">
        <label className="admin-filters__field">
          <span className="admin-filters__label">بحث</span>
          <input
            className="admin-filters__control"
            type="search"
            dir="ltr"
            placeholder="ابحث بالبريد الإلكتروني..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : list.data.length === 0 ? (
        <AdminEmpty
          message={
            search.trim() !== ''
              ? 'لا توجد نتائج مطابقة للبحث'
              : 'لا يوجد مشتركون بعد'
          }
        />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>البريد الإلكتروني</th>
                <th>الحالة</th>
                <th>تاريخ الاشتراك</th>
                <th>تاريخ إلغاء الاشتراك</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((subscriber) => (
                <tr key={subscriber.id}>
                  <td className="admin-table__mono">{subscriber.email}</td>
                  <td>
                    <span
                      className={`admin-badge ${
                        subscriber.is_active
                          ? 'admin-badge--published'
                          : 'admin-badge--archived'
                      }`}
                    >
                      {subscriber.is_active ? 'نشط' : 'غير نشط'}
                    </span>
                  </td>
                  <td>{formatDateTime(subscriber.subscribed_at)}</td>
                  <td>{formatDateTime(subscriber.unsubscribed_at)}</td>
                  <td>
                    {confirmDeleteId === subscriber.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف المشترك «{subscriber.email}»؟
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(subscriber)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${subscriber.id}`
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
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          onClick={() => void handleToggleActive(subscriber, !subscriber.is_active)}
                          disabled={busy != null}
                        >
                          {subscriber.is_active ? 'إلغاء الاشتراك' : 'إعادة التفعيل'}
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          onClick={() => void handleDelete(subscriber)}
                          disabled={busy != null}
                        >
                          حذف
                        </button>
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
