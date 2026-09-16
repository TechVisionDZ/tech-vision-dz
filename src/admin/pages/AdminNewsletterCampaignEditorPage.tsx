import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import {
  createNewsletterCampaign,
  getAdminNewsletterCampaign,
  sendNewsletterCampaign,
  updateNewsletterCampaign,
  writeAdminAuditLog,
  type AdminNewsletterCampaignDetail,
  type NewsletterCampaignInput,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import {
  AdminError,
  AdminLoading,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminState'
import { AdminModal } from '../components/AdminModal'
import { toAdminErrorText } from '../lib/errors'

interface Message {
  type: 'success' | 'error'
  text: string
}

type ConfirmAction = 'test' | 'send' | null

export function AdminNewsletterCampaignEditorPage() {
  const { id } = useParams()
  const isNew = id == null

  const detail = useAsyncData<AdminNewsletterCampaignDetail | null>(() =>
    id ? getAdminNewsletterCampaign(id) : Promise.resolve(null),
  )

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={isNew ? 'حملة جديدة' : `تحرير: ${detail.data?.subject ?? ''}`}
      >
        <Link
          to="/admin/newsletter/campaigns"
          className="admin-btn admin-btn--secondary admin-btn--sm"
        >
          العودة للحملات
        </Link>
      </AdminPageHeader>
      <p className="admin-page__intro">
        محتوى الحملة يُخزَّن مسودة حتى تُرسَل. لن يُرسل أي بريد فعلي قبل تأكيد
        الإرسال النهائي.
      </p>

      {detail.loading ? (
        <AdminLoading />
      ) : detail.error ? (
        <AdminError onRetry={detail.reload} />
      ) : detail.data && detail.data.status !== 'draft' ? (
        <div className="admin-card">
          <p className="admin-card__title">
            هذه الحملة {detail.data.status === 'sent' ? 'أُرسلت' : 'قيد المعالجة'} ولا
            يمكن تحريرها.
          </p>
          <p className="admin-card__subtitle">
            <Link to={`/admin/newsletter/campaigns/${detail.data.id}`}>
              عرض تفاصيل الحملة
            </Link>
          </p>
        </div>
      ) : (
        <CampaignEditorForm
          key={detail.data?.id ?? 'new'}
          campaign={detail.data}
          onChanged={() => detail.reload()}
        />
      )}
    </div>
  )
}

interface CampaignEditorFormProps {
  campaign: AdminNewsletterCampaignDetail | null
  onChanged: () => void
}

function CampaignEditorForm({ campaign, onChanged }: CampaignEditorFormProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const isNew = id == null

  const [subject, setSubject] = useState(campaign?.subject ?? '')
  const [html, setHtml] = useState(campaign?.html_content ?? '')
  const [text, setText] = useState(campaign?.text_content ?? '')
  const [preview, setPreview] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmAction>(null)

  const canSend = !isNew && campaign?.status === 'draft'

  async function handleSaveDraft() {
    if (busy || !session?.user?.id) {
      return
    }
    if (!subject.trim() || (!html.trim() && !text.trim())) {
      setMessage({
        type: 'error',
        text: 'أدخل عنواناً ومحتوى (HTML أو نصاً بديلاً) قبل الحفظ.',
      })
      return
    }
    setBusy(true)
    setMessage(null)
    const input: NewsletterCampaignInput = {
      subject: subject.trim(),
      html_content: html.trim(),
      text_content: text.trim() !== '' ? text.trim() : null,
    }
    try {
      if (isNew) {
        const campaignId = await createNewsletterCampaign(input)
        void writeAdminAuditLog({
          actor_id: session.user.id,
          action: 'newsletter_campaign_create',
          table_name: 'newsletter_campaigns',
          row_id: campaignId,
          new_value: { subject: input.subject },
        })
        navigate(`/admin/newsletter/campaigns/${campaignId}`, { replace: true })
      } else {
        await updateNewsletterCampaign(id!, input)
        void writeAdminAuditLog({
          actor_id: session.user.id,
          action: 'newsletter_campaign_update',
          table_name: 'newsletter_campaigns',
          row_id: id!,
          new_value: { subject: input.subject },
        })
        onChanged()
        setMessage({ type: 'success', text: 'تم حفظ التعديلات' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
    } finally {
      setBusy(false)
    }
  }

  async function handleSend(action: Exclude<ConfirmAction, null>) {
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
      if (action === 'test') {
        void writeAdminAuditLog({
          actor_id: session.user.id,
          action: 'newsletter_campaign_test_send',
          table_name: 'newsletter_campaigns',
          row_id: id,
        })
        setMessage({
          type: 'success',
          text: 'تم إرسال رسالة تجريبية إلى عنوان الاختبار المُعد على الخادم.',
        })
        onChanged()
      } else {
        void writeAdminAuditLog({
          actor_id: session.user.id,
          action: 'newsletter_campaign_send',
          table_name: 'newsletter_campaigns',
          row_id: id,
          new_value: {
            recipients: result.recipients,
            sent: result.sent,
            failed: result.failed,
          },
        })
        navigate(`/admin/newsletter/campaigns/${id}`)
      }
    } catch (error) {
      setMessage({ type: 'error', text: toAdminErrorText(error) })
      setBusy(false)
    }
  }

  return (
    <>
      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {!isNew && campaign && (
        <div className="admin-editor__status">
          <span className="admin-editor__status-label">الحالة:</span>
          <StatusBadge status={campaign.status} />
        </div>
      )}

      <div className="admin-editor">
        <label className="admin-field">
          <span className="admin-field__label">الموضوع (مطلوب)</span>
          <input
            className="admin-field__control"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={200}
          />
        </label>

        <label className="admin-field">
          <span className="admin-field__label">المحتوى HTML</span>
          <textarea
            className="admin-field__control admin-field__control--textarea admin-field__control--body"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            rows={14}
            placeholder="<h2>عنوان الخبر</h2><p>المحتوى...</p>"
          />
        </label>

        <label className="admin-field">
          <span className="admin-field__label">نص بديل (اختياري)</span>
          <textarea
            className="admin-field__control admin-field__control--textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="نسخة نصية تُستخدم لعملاء البريد الذين يعطلون HTML."
          />
        </label>

        <div className="admin-editor__actions">
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={() => setPreview((prev) => !prev)}
            disabled={busy}
          >
            {preview ? 'إخفاء المعاينة' : 'معاينة'}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={() => void handleSaveDraft()}
            disabled={busy}
          >
            {busy ? 'جاري الحفظ...' : 'حفظ المسودة'}
          </button>
          {canSend && (
            <>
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
            </>
          )}
        </div>

        {preview && html.trim() !== '' && (
          <div className="admin-campaign-preview">
            <div
              className="admin-campaign-preview__frame"
              dangerouslySetInnerHTML={{ __html: html }}
            />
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
    </>
  )
}